import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Login from "./Login";
import Landing from "./Landing";
import Dashboard from "./Dashboard";
import Register from "./Register";
import Profile from "./Profile";
import Admin from "./Admin";

//  Protected Profile Route
const ProfileRoute = () => {
  const role = localStorage.getItem("role");

  console.log("ProfileRoute Role:", role); 

  if (role === "admin") {
    return <Navigate to="/admin" replace />;
  }

  return <Profile />;
};

//  Protected Dashboard Route
const DashboardRoute = () => {
  const role = localStorage.getItem("role");

  console.log("DashboardRoute Role:", role); // 

  if (role === "admin") {
    return <Navigate to="/admin" replace />;
  }

  return <Dashboard />;
};
function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/*  Protected Routes */}
        <Route path="/profile" element={<ProfileRoute />} />
        <Route path="/dashboard" element={<DashboardRoute />} />

        <Route path="/admin" element={<Admin />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;