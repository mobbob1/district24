import React, { useContext } from 'react';
import { Link } from 'react-router-dom';
import { FaBars, FaUser, FaSignOutAlt } from 'react-icons/fa';
import { AuthContext } from '../../context/AuthContext';

const Header = ({ toggleSidebar }) => {
  const { user, logout } = useContext(AuthContext);

  return (
    <header className="header">
      <div className="logo">
        <button className="menu-toggle" onClick={toggleSidebar}>
          <FaBars />
        </button>
        <Link to="/">
          <h1>District 24</h1>
        </Link>
      </div>
      
      <div className="header-right">
        {user ? (
          <div className="user-controls">
            <span className="user-name">
              <FaUser /> {user.username}
            </span>
            <button className="btn btn-sm btn-outline-light" onClick={logout}>
              <FaSignOutAlt /> Logout
            </button>
          </div>
        ) : (
          <Link to="/login" className="btn btn-sm btn-outline-light">
            Login
          </Link>
        )}
      </div>
    </header>
  );
};

export default Header;
