import { FaGithub, FaLinkedin, FaRegCopyright } from "react-icons/fa";
import { IoIosGlobe } from "react-icons/io";

function Footer() {
  return (
    <footer className="flex justify-between align-items">
      <p className="flex items-center">
        Created by Natalie Falcon
        <span className=" flex align-center mx-1">
          <FaRegCopyright size={10} />
        </span>
        2026
      </p>

      <div className="flex gap-6">
        <IoIosGlobe size={25} />
        <FaLinkedin size={25} />
        <FaGithub size={25} />
      </div>
    </footer>
  );
}

export default Footer;
