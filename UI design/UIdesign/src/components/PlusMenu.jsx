// import React, { useState } from "react";
// import "../css/plusmenu.css";

// const PlusMenu = () => {
//   const [open, setOpen] = useState(false);

//   return (
//     <div className="plus-menu-wrapper">
//       <button className="plus-btn" onClick={() => setOpen(!open)}>
//         +
//       </button>

//       {open && (
//         <div className="menu-dropdown">
//           <MenuItem text="CSV" />
//           <MenuItem text="JSON" />
//           <MenuItem text="Excel" />
//           <MenuItem text="XML" />
//           <MenuItem text="Attachments" />
//         </div>
//       )}
//     </div>
//   );
// };

// const MenuItem = ({ icon, text, arrow }) => {
//   return (
//     <div className="menu-item">
//       <div className="menu-left">
//         <span className="menu-icon">{icon}</span>
//         <span>{text}</span>
//       </div>
//       {arrow && <span className="menu-arrow">›</span>}
//     </div>
//   );
// };

// export default PlusMenu;
// import React, { useState } from "react";
// import UploadOption from "./UploadOption";
// import "../css/plusmenu.css";

// const PlusMenu = () => {
  
//   const [selectedType, setSelectedType] = useState(null);

//   return (
//     <div className="plus-menu-wrapper">
//       <button className="plus-btn">+</button>

//       <div className="menu-dropdown">
//         <div onClick={() => setSelectedType("CSV")}>CSV</div>
//         <div onClick={() => setSelectedType("JSON")}>JSON</div>
//         <div onClick={() => setSelectedType("EXCEL")}>Excel</div>
//         <div onClick={() => setSelectedType("XML")}>XML</div>
//       </div>

//       {selectedType && <UploadOption type={selectedType} />}
//     </div>
//   );
// };

// export default PlusMenu;


import React, { useState } from "react";
import UploadOption from "./UploadOption";
import "../css/plusmenu.css";

const PlusMenu = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedType, setSelectedType] = useState(null);

  const handleSelect = (type) => {
    setSelectedType(type);
    setIsOpen(false); // close dropdown after click
  };

  return (
    <div className="plus-menu-wrapper">
      {/* + Button */}
      <button
        className="plus-btn"
        onClick={() => setIsOpen(!isOpen)}
      >
        +
      </button>

      {/* Dropdown */}
      {isOpen && (
        <div className="menu-dropdown">
          <div onClick={() => handleSelect("CSV")}>CSV</div>
          <div onClick={() => handleSelect("JSON")}>JSON</div>
          <div onClick={() => handleSelect("EXCEL")}>Excel</div>
          <div onClick={() => handleSelect("XML")}>XML</div>
        </div>
      )}

      {/* Upload Component */}
      {selectedType && <UploadOption type={selectedType} />}
    </div>
  );
};

export default PlusMenu;

