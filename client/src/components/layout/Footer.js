import React from 'react';

const Footer = () => {
  const currentYear = new Date().getFullYear();
  
  return (
    <footer className="footer">
      <div className="container">
        <p>&copy; {currentYear} District 24 Restaurant. All rights reserved.</p>
      </div>
    </footer>
  );
};

export default Footer;
