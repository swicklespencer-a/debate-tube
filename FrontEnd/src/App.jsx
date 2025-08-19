// Main application component with routing configuration
import React from 'react';
import { Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import Practice from './pages/Practice';
import CreateRoundForm from './components/CreateRoundForm';
import Watch from './pages/Watch';
import Learn from './pages/Learn';
import Profile from './pages/Profile';
import Login from './pages/Login';
import RoundDetail from './pages/RoundDetail';
import UserProfile from './pages/UserProfile';
import EditProfile from './pages/EditProfile';
import PremiumContentAdmin from './pages/PremiumContentAdmin';
import PremiumContentLibrary from './pages/PremiumContentLibrary';
import PremiumContentViewer from './pages/PremiumContentViewer';

function App() {
  return (
    <div className="App">
      <Navbar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/practice" element={<Practice />} />
        <Route path="/create-round" element={<CreateRoundForm />} />
        <Route path="/watch" element={<Watch />} />
        <Route path="/learn" element={<Learn />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/login" element={<Login />} />
        <Route path="/round/:roundId" element={<RoundDetail />} />
        <Route path="/user/:uid" element={<UserProfile />} />
        <Route path="/edit-profile" element={<EditProfile />} />
        <Route path="/admin" element={<PremiumContentAdmin />} />
        <Route path="/premium" element={<PremiumContentLibrary />} />
        <Route path="/premium/:contentId" element={<PremiumContentViewer />} />
      </Routes>
    </div>
  );
}

export default App;