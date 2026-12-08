import { FaGithub, FaLinkedin, FaRegCopyright } from "react-icons/fa";
import { IoIosGlobe } from "react-icons/io";
import { Link } from "react-router";

function Footer() {
  return (
    <footer className="border-t border-line-100">
      <div className="page-container flex flex-wrap items-center justify-between gap-4 py-7 text-sm text-muted-200">
        <p className="flex items-center">
          Created by Natalie Falcon
          <span className=" flex align-center mx-1">
            <FaRegCopyright size={10} />
          </span>
          2026
        </p>

        <div className="flex gap-6">
          <Link to="dummypage">
            <IoIosGlobe size={25} />
          </Link>

          <Link to="dummypage">
            <FaLinkedin size={25} />
          </Link>

          <Link to="dummypage">
            <FaGithub size={25} />
          </Link>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
