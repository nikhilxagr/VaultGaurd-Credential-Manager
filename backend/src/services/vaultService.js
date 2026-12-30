const { ObjectId } = require("mongodb");
const config = require("../config/env");
const { getDb } = require("../config/db");
const { HttpError } = require("../utils/httpError");
const {
  randomBytes,
  KDF_ALGORITHM_ARGON2ID,
  KDF_ALGORITHM_SCRYPT,
  KDF_VERSION_LEGACY,
  createArgon2KdfConfig,
  deriveVaultSecrets,
  encryptBuffer,
  decryptToBuffer,
  safeCompareBase64,
} = require("../utils/crypto");

const VAULT_META_COLLECTION = "vault_meta";

const sessions = new Map();

const getMetaCollection = () => getDb().collection(VAULT_META_COLLECTION);

const sessionTtlMs = () => config.SESSION_TTL_MINUTES * 60 * 1000;

const toObjectId = (value) => {
  if (!ObjectId.isValid(value)) {
    throw new HttpError(400, "Invalid user id.");
  }

  return new ObjectId(value);
};

const getArgon2KdfParams = () => {
  return {
    algorithm: KDF_ALGORITHM_ARGON2ID,
    keyLength: 32,
    timeCost: config.ARGON2_TIME_COST,
    memoryCost: config.ARGON2_MEMORY_COST_KIB,
    parallelism: config.ARGON2_PARALLELISM,
  };
};

const buildVaultKdfConfig = () => {
  return createArgon2KdfConfig({
    timeCost: config.ARGON2_TIME_COST,
    memoryCost: config.ARGON2_MEMORY_COST_KIB,
    parallelism: config.ARGON2_PARALLELISM,
  });
};

const cleanupExpiredSessions = () => {
  const now = Date.now();

  for (const [token, session] of sessions.entries()) {
    if (session.expiresAt <= now) {
      if (Buffer.isBuffer(session.vaultKey)) {
        session.vaultKey.fill(0);
      }
      sessions.delete(token);
    }
  }
};

const getVaultMetadata = async (userId) => {
  const objectId = toObjectId(userId);
  return getMetaCollection().findOne({ userId: objectId });
};

const ensureVaultMetadata = async (userId) => {
  const metadata = await getVaultMetadata(userId);
  if (!metadata) {
    throw new HttpError(
      404,
      "Vault is not initialized. Set up a master password first.",
    );
  }

  return metadata;
};

const getMetadataKdfConfig = (metadata) => {
  if (metadata?.kdf?.salt) {
    return {
      ...metadata.kdf,
      algorithm: metadata.kdf.algorithm || KDF_ALGORITHM_ARGON2ID,
      keyLength: metadata.kdf.keyLength || 32,
      version: Number.isInteger(metadata.kdf.version)
        ? metadata.kdf.version
        : KDF_VERSION_LEGACY,
    };
  }

  if (typeof metadata?.salt === "string") {
    return {
      algorithm: KDF_ALGORITHM_SCRYPT,
      keyLength: 32,
      salt: metadata.salt,
      version: KDF_VERSION_LEGACY,
    };
  }

  throw new HttpError(500, "Vault metadata is missing KDF configuration.");
};

const migrateVaultKdf = async (userId, masterPassword, vaultKey) => {
  const objectId = toObjectId(userId);
  const nextKdf = buildVaultKdfConfig();
  const { passwordHash: nextPasswordHash, keyEncryptionKey: nextKeyEncryptionKey } =
    await deriveVaultSecrets(masterPassword, nextKdf);

  let nextWrappedVaultKey;
  try {
    nextWrappedVaultKey = encryptBuffer(vaultKey, nextKeyEncryptionKey);
  } finally {
    nextKeyEncryptionKey.fill(0);
  }

  await getMetaCollection().updateOne(
    { userId: objectId },
    {
      $set: {
        kdf: nextKdf,
        passwordHash: nextPasswordHash,
        wrappedVaultKey: nextWrappedVaultKey,
        updatedAt: new Date(),
      },
      $unset: {
        salt: "",
      },
    },
  );
};

const ensureVaultIndexes = async () => {
  const collection = getMetaCollection();
  await collection.createIndex({ userId: 1 }, { unique: true });
  await collection.createIndex({ updatedAt: -1 });
};

const isVaultInitialized = async (userId) => {
  const metadata = await getVaultMetadata(userId);
  return Boolean(metadata);
};

const setupMasterPassword = async (userId, masterPassword) => {
  const metadata = await getVaultMetadata(userId);
  if (metadata) {
    throw new HttpError(409, "Vault is already initialized.");
  }

  const objectId = toObjectId(userId);
  const kdf = buildVaultKdfConfig();
  const { passwordHash, keyEncryptionKey } = await deriveVaultSecrets(
    masterPassword,
    kdf,
  );
  const vaultKey = randomBytes(32);

  let wrappedVaultKey;
  try {
    wrappedVaultKey = encryptBuffer(vaultKey, keyEncryptionKey);
  } finally {
    keyEncryptionKey.fill(0);
    vaultKey.fill(0);
  }

  const now = new Date();

  await getMetaCollection().insertOne({
    userId: objectId,
    kdf,
    passwordHash,
    wrappedVaultKey,
    createdAt: now,
    updatedAt: now,
  });

  return {
    initialized: true,
    createdAt: now,
  };
};

const unlockVault = async (userId, masterPassword) => {
  const metadata = await ensureVaultMetadata(userId);
  const kdf = getMetadataKdfConfig(metadata);
  const { passwordHash, keyEncryptionKey, isLegacyScheme } =
    await deriveVaultSecrets(masterPassword, kdf);

  if (!safeCompareBase64(passwordHash, metadata.passwordHash)) {
    keyEncryptionKey.fill(0);
    throw new HttpError(401, "Invalid master password.");
  }

  let vaultKey;
  try {
    vaultKey = decryptToBuffer(metadata.wrappedVaultKey, keyEncryptionKey);
  } finally {
    keyEncryptionKey.fill(0);
  }

  if (isLegacyScheme || kdf.algorithm === KDF_ALGORITHM_SCRYPT) {
    // Opportunistic migration upgrades legacy scrypt and v1 argon2id vaults to HKDF-split keys.
    try {
      await migrateVaultKdf(userId, masterPassword, vaultKey);
    } catch (error) {
      console.warn("Legacy vault KDF migration failed:", error.message);
    }
  }

  const token = randomBytes(32).toString("hex");
  const expiresAt = Date.now() + sessionTtlMs();

  sessions.set(token, {
    vaultKey,
    expiresAt,
    createdAt: Date.now(),
    userId,
  });

  return {
    token,
    expiresAt: new Date(expiresAt).toISOString(),
  };
};

const getSession = (token, userId) => {
  if (!token) {
    return null;
  }

  cleanupExpiredSessions();
  const session = sessions.get(token);

  if (!session) {
    return null;
  }

  if (userId && session.userId !== userId) {
    return null;
  }

  const renewedExpiresAt = Date.now() + sessionTtlMs();
  session.expiresAt = renewedExpiresAt;
  sessions.set(token, session);

  return {
    ...session,
    expiresAt: renewedExpiresAt,
  };
};

const lockSession = (token) => {
  if (!token) {
    return false;
  }

  const session = sessions.get(token);
  if (session && Buffer.isBuffer(session.vaultKey)) {
    session.vaultKey.fill(0);
  }

  return sessions.delete(token);
};

const clearUserSessions = (userId) => {
  let cleared = 0;

  for (const [token, session] of sessions.entries()) {
    if (session.userId === userId) {
      if (Buffer.isBuffer(session.vaultKey)) {
        session.vaultKey.fill(0);
      }
      sessions.delete(token);
      cleared += 1;
    }
  }

  return cleared;
};

const getVaultStatus = async (userId, token) => {
  cleanupExpiredSessions();
  const initialized = await isVaultInitialized(userId);
  const unlocked = token ? Boolean(getSession(token, userId)) : false;

  return {
    initialized,
    unlocked,
  };
};

const getVaultKdfParams = async (userId) => {
  const metadata = await getVaultMetadata(userId);

  if (metadata?.kdf?.algorithm === KDF_ALGORITHM_ARGON2ID) {
    return {
      algorithm: metadata.kdf.algorithm,
      keyLength: metadata.kdf.keyLength || 32,
      timeCost: metadata.kdf.timeCost || config.ARGON2_TIME_COST,
      memoryCost: metadata.kdf.memoryCost || config.ARGON2_MEMORY_COST_KIB,
      parallelism: metadata.kdf.parallelism || config.ARGON2_PARALLELISM,
    };
  }

  return getArgon2KdfParams();
};

module.exports = {
  ensureVaultIndexes,
  isVaultInitialized,
  setupMasterPassword,
  unlockVault,
  getSession,
  lockSession,
  clearUserSessions,
  getVaultStatus,
  getVaultKdfParams,
};
