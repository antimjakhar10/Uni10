import { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';

interface Category {
  name: string;
  slug: string;
  gender?: string;
}

interface DropdownProps {
  title: string;
  gender: 'male' | 'female';
  children: React.ReactNode;
}

export const Dropdown: React.FC<DropdownProps> = ({ title, gender, children }) => {
  const [isOpen, setIsOpen] = useState(false);
  const timeoutRef = useRef<number | null>(null);

  const handleMouseEnter = () => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    setIsOpen(true);
  };

  const handleMouseLeave = () => {
    timeoutRef.current = window.setTimeout(() => {
      setIsOpen(false);
    }, 250); // Increased delay for even smoother interaction
  };

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  return (
    <div 
      className="relative"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <Link
        to={`/shop?gender=${gender}`}
        className="text-sm font-semibold px-3 py-2 rounded-full text-white/90 hover:bg-white/10 transition-all duration-300 ease-in-out flex items-center gap-1"
      >
        {title}
        <ChevronDown className={`h-3 w-3 transition-transform duration-300 ease-in-out ${isOpen ? 'rotate-180' : ''}`} />
      </Link>
      
      <div className={`absolute top-full left-0 mt-1 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-2 z-[100] transition-all duration-350 ease-in-out origin-top ${
        isOpen 
          ? 'opacity-100 scale-100 translate-y-0 visible' 
          : 'opacity-0 scale-95 -translate-y-1 invisible'
      }`}>
        {children}
      </div>
    </div>
  );
};
