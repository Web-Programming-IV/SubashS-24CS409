import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { AuthProvider, useAuth } from "./auth";
import { ThemeProvider } from "./theme";
import { Login, Register } from "./pages/Auth";
import Dashboard from "./pages/Dashboard";

const Guard = ({ children }) => (useAuth().user ? children : <Navigate to="/login" replace />);
const Guest = ({ children }) => (useAuth().user ? <Navigate to="/" replace /> : children);

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <Toaster
          position="top-right"
          toastOptions={{
            className: "!rounded-xl !bg-slate-900 !text-white !text-sm !shadow-lg",
          }}
        />
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<Guest><Login /></Guest>} />
            <Route path="/register" element={<Guest><Register /></Guest>} />
            <Route path="/" element={<Guard><Dashboard /></Guard>} />
            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
