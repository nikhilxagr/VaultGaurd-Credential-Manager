import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import Navbar from "@/components/Navbar";
import LandingPage from "@/components/LandingPage";
import DocsPage from "@/components/DocsPage";
import Manager from "@/components/Manager";
import Footer from "@/components/Footer";
import { useVaultApp } from "@/hooks/useVaultApp";

function App() {
  const app = useVaultApp();

  const renderMain = () => {
    if (app.view === "landing") {
      return <LandingPage app={app} />;
    }

    if (app.view === "docs") {
      return <DocsPage app={app} />;
    }

    return <Manager app={app} />;
  };

  return (
    <div className="app-shell">
      <ToastContainer position="top-right" autoClose={2800} theme={app.theme} />
      <Navbar app={app} />
      <main className="app-main">{renderMain()}</main>
      <Footer app={app} />
    </div>
  );
}

export default App;
