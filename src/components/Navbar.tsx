import { Link, useLocation, useNavigate } from "react-router-dom";
import { ShoppingCart, Menu, User, Heart, Search, X, Sparkles, ArrowLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useCart } from "@/contexts/CartContext";
import { Dropdown } from "@/components/Dropdown";
import {
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";

interface NavbarProps {
  cartItemCount?: number;
}

export const Navbar = ({ cartItemCount = 0 }: NavbarProps) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearchExpanded, setIsSearchExpanded] = useState(false);
  const [showMenCategories, setShowMenCategories] = useState(false);
  const [showWomenCategories, setShowWomenCategories] = useState(false);
  const [categories, setCategories] = useState<any[]>([]);
  const [categoriesLoaded, setCategoriesLoaded] = useState(false);
  const desktopSearchRef = useRef<HTMLInputElement>(null);

  const { user, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const isHome = location.pathname === "/";

  // Fetch categories only when needed (lazy load)
  const fetchCategories = useCallback(async () => {
    if (categoriesLoaded) return;
    try {
      const categoriesResponse = await fetch('/api/categories');
      const categoriesResult = await categoriesResponse.json();
      const categoriesList = categoriesResult.ok && Array.isArray(categoriesResult.data) ? categoriesResult.data : [];
      setCategories(categoriesList);
      setCategoriesLoaded(true);
    } catch (error) {
      console.error('Failed to fetch categories:', error);
    }
  }, [categoriesLoaded]);

  // Fetch categories when dropdown menus are opened
  useEffect(() => {
    if (showMenCategories || showWomenCategories || isMenuOpen) {
      fetchCategories();
    }
  }, [showMenCategories, showWomenCategories, isMenuOpen, fetchCategories]);

  // safe cart context
  const cart = (() => {
    try {
      return useCart();
    } catch {
      return null as any;
    }
  })();

  const liveCount = cart ? cart.count : cartItemCount;

  // Memoize category filtering to prevent unnecessary re-renders
  const menCategories = useMemo(() => {
    return categories.filter(category => category.gender === 'male');
  }, [categories]);

  const womenCategories = useMemo(() => {
    return categories.filter(category => category.gender === 'female');
  }, [categories]);

  const handleSearch = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/shop?q=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery("");
      // Close mobile menu after search
      setIsMenuOpen(false);
      // Collapse search if expanded
      setIsSearchExpanded(false);
      // Blur the desktop search input
      if (desktopSearchRef.current) {
        desktopSearchRef.current.blur();
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      handleSearch(e);
    }
  };

  const handleSearchFocus = () => {
    setIsSearchExpanded(true);
  };

  const handleSearchCollapse = () => {
    setIsSearchExpanded(false);
    setSearchQuery("");
  };

  return (
    <>
      <nav className="fixed top-0 left-0 right-0 z-50 bg-black text-white border-b border-gray-800">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link
            to="/"
            className="flex items-center gap-2"
            aria-label="UNI10 Home"
          >
            <img
              src="/uni10-logo.png"
              alt="UNI10"
              className="h-11 md:h-12 lg:h-[52px] w-auto select-none"
              width={160}
              height={52}
              loading={isHome ? "eager" : "lazy"}
              decoding="async"
              fetchPriority={isHome ? "high" : "low"}
            />
          </Link>

          {/* Mobile Search Bar - Only visible on mobile */}
          <div className={`md:hidden transition-all duration-300 ease-in-out ${
            isSearchExpanded 
              ? 'absolute inset-0 z-50 bg-white px-4' 
              : 'hidden'
          }`}>
            {isSearchExpanded && (
              // Expanded search bar
              <div className="flex items-center h-full">
                <div
                  onClick={handleSearchCollapse}
                  className="hover:bg-black/10 mr-2 p-2 min-w-[44px] min-h-[44px] flex items-center justify-center cursor-pointer"
                  style={{ color: '#000000' }}
                >
                  <ArrowLeft className="h-5 w-5" style={{ color: '#000000' }} />
                </div>
                <form onSubmit={handleSearch} className="flex-1">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-black pointer-events-none" />
                    <Input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      onKeyDown={handleKeyDown}
                      autoFocus
                      style={{ 
                        color: '#000000',
                        backgroundColor: '#ffffff',
                        borderColor: '#d1d5db'
                      }}
                      className="w-full pl-10 pr-8 h-9 text-sm border-gray-300 placeholder:text-gray-500 focus-visible:ring-black/20 focus-visible:bg-white focus-visible:border-gray-400 focus-visible:ring-1"
                      placeholder="Search products or categories..."
                    />
                    {searchQuery && (
                      <Button
                        type="button"
                        variant="link"
                        size="icon"
                        className="absolute right-1 top-1/2 transform -translate-y-1/2 h-6 w-6 text-black hover:text-black no-underline"
                        onClick={() => setSearchQuery("")}
                      >
                        <X className="h-4 w-4 text-black" />
                      </Button>
                    )}
                  </div>
                </form>
              </div>
            )}
          </div>

          {/* Desktop Navigation and Search */}
          <div className="hidden md:flex items-center gap-4 flex-1 max-w-4xl mx-4">
            <div className="flex items-center gap-1">
              {[
                { to: "/", label: "Home" },
                { to: "/shop", label: "Shop" },
                { to: "/shop/new-arrivals", label: "New Arrivals", isNew: true },
              ].map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`text-sm font-semibold px-3 py-2 rounded-full text-white/90 hover:bg-white/10 transition relative`}
                >
                  {item.isNew && (
                    <Sparkles className="absolute -top-1 -right-1 h-5 w-5 text-yellow-400 animate-pulse" />
                  )}
                  {item.label}
                </Link>
              ))}
              
              {/* Men Dropdown */}
              <Dropdown title="Men" gender="male">
                {menCategories.map((category) => (
                  <Link
                    key={category.slug || category.name}
                    to={`/collection/${category.slug || category.name}`}
                    className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 hover:text-gray-900 transition-colors"
                  >
                    {category.name}
                  </Link>
                ))}
              </Dropdown>

              {/* Women Dropdown */}
              <Dropdown title="Women" gender="female">
                {womenCategories.map((category) => (
                  <Link
                    key={category.slug || category.name}
                    to={`/collection/${category.slug || category.name}`}
                    className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 hover:text-gray-900 transition-colors"
                  >
                    {category.name}
                  </Link>
                ))}
              </Dropdown>
              
              <Link
                to="/wishlist"
                className="text-sm font-semibold px-3 py-2 rounded-full text-white/90 hover:bg-white/10 transition"
              >
                Wishlist
              </Link>
            </div>
            
            {/* Search Bar - Desktop - Increased Size */}
            <form onSubmit={handleSearch} className="flex-1 max-w-lg">
              <div className="relative">
                <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400 pointer-events-none" />
                <input
                  id="desktop-search-input"
                  ref={desktopSearchRef}
                  type="text"
                  placeholder="Search products or categories..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={handleKeyDown}
                  className="pl-12 pr-12 h-11 w-full rounded-md border border-gray-300 bg-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-black/20 focus:border-gray-400"
                />
                {searchQuery && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="absolute right-2 top-1/2 transform -translate-y-1/2 h-8 w-8 text-gray-400 hover:text-white"
                    onClick={() => setSearchQuery("")}
                  >
                    <X className="h-5 w-5" />
                  </Button>
                )}
              </div>
            </form>
          </div>

          {/* Actions */}
         <div className="flex items-center -space-x-2 md:space-x-0 md:gap-2">
  {/* Mobile Search Icon - Only visible on mobile */}
  <Button
    type="button"
    variant="link"
    size="icon"
    onClick={handleSearchFocus}
    className="md:hidden text-white hover:text-white hover:bg-white/10 no-underline"
    aria-label="Search"
  >
    <Search className="h-5 w-5 text-white" />
  </Button>
  
  {user ? (
    <>
      {/* Support: pehle se hi sirf md+ pe dikh raha tha */}
      <Link to="/account/support" className="hidden md:block">
        <Button
          variant="link"
          size="sm"
          className="text-white hover:text-black hover:bg-white no-underline px-3 py-2 transition-colors"
        >
          Support
        </Button>
      </Link>
      {/* Dashboard / User Profile - only show for non-admin users */}
      {user.role !== 'admin' && (
        <Link to="/dashboard">
          <Button
            variant="link"
            size="icon"
            className="text-white md:hover:text-black hover:bg-white/10 md:hover:bg-white no-underline transition-colors"
          >
            <User className="h-5 w-5 text-white md:hover:text-black" />
          </Button>
        </Link>
      )}
      {/* For admin users, show link to admin panel */}
      {user.role === 'admin' && (
        <Link to="/admin">
          <Button
            variant="link"
            size="icon"
            className="text-white md:hover:text-black hover:bg-white/10 md:hover:bg-white no-underline transition-colors"
          >
            <User className="h-5 w-5 text-white md:hover:text-black" />
          </Button>
        </Link>
      )}
    </>
  ) : (
    <Link to="/auth">
      <Button
        variant="link"
        size="icon"
        className="text-white md:hover:text-black hover:bg-white/10 md:hover:bg-white no-underline transition-colors"
      >
        <User className="h-5 w-5" />
      </Button>
    </Link>
  )}
  {/* Cart (same desktop + mobile) */}
  <Link to="/cart">
    <Button
      variant="link"
      size="icon"
      className="relative text-white md:hover:text-black hover:bg-white/10 md:hover:bg-white no-underline transition-colors"
    >
      <ShoppingCart className="h-5 w-5 md:inherit-color" />
      {liveCount > 0 && (
        <span className="absolute -top-1 -right-1 bg-primary text-primary-foreground rounded-full w-5 h-5 text-xs flex items-center justify-center font-bold">
          {liveCount}
        </span>
      )}
    </Button>
  </Link>
  {/* Mobile Menu Toggle (only mobile) */}
  <Button
    variant="link"
    size="icon"
    className="md:hidden text-white hover:text-white hover:bg-white/10 no-underline"
    onClick={() => setIsMenuOpen(!isMenuOpen)}
    aria-label="Toggle menu"
  >
    <Menu className="h-5 w-5 text-white" />
  </Button>
</div>
        </div>

       {isMenuOpen && (
  <div className="md:hidden py-4 border-t mt-4 mb-4 relative overflow-y-auto max-h-[80vh]" style={{ zIndex: 999999 }}>
    {/* Close Button */}
    <button
      onClick={() => setIsMenuOpen(false)}
      className="absolute top-2 right-2 p-2 rounded-full hover:bg-gray-100 transition-colors"
      style={{ zIndex: 999999 }}
      aria-label="Close menu"
    >
      <X className="h-5 w-5" />
    </button>

    <div className="flex flex-col gap-1 pt-8 relative" style={{ zIndex: 999998 }}>

      {[
        { to: "/", label: "Home" },
        { to: "/shop", label: "Shop" },
        { to: "/shop/new-arrivals", label: "New Arrivals", isNew: true },
      ].map((item) => (
        <Link
          key={item.to}
          to={item.to}
          className="text-base font-semibold px-3 py-3 rounded-md text-gray-900 hover:bg-gray-100 transition-colors relative"
          onClick={() => setIsMenuOpen(false)}
        >
          {item.isNew && (
            <Sparkles className="absolute top-2 right-2 h-5 w-5 text-yellow-400 animate-pulse" />
          )}
          {item.label}
        </Link>
      ))}

      {/* Mobile Men Section */}
      <div className="flex flex-col">
        <button
          onClick={() => setShowMenCategories(!showMenCategories)}
          className="text-base font-semibold px-3 py-3 rounded-md text-gray-900 hover:bg-gray-100 transition-colors flex items-center justify-between"
        >
          <span>Men</span>
          {showMenCategories ? <ChevronRight className="h-4 w-4 rotate-90" /> : <ChevronRight className="h-4 w-4" />}
        </button>

        {showMenCategories && menCategories.map((category) => (
          <Link
            key={category.slug || category.name}
            to={`/collection/${category.slug || category.name}`}
            className="text-sm text-gray-600 px-6 py-2 rounded hover:bg-gray-100 mb-1 block"
            onClick={() => setIsMenuOpen(false)}
          >
            {category.name}
          </Link>
        ))}
      </div>

      {/* Mobile Women Section */}
      <div className="flex flex-col">
        <button
          onClick={() => setShowWomenCategories(!showWomenCategories)}
          className="text-base font-semibold px-3 py-3 rounded-md text-gray-900 hover:bg-gray-100 transition-colors flex items-center justify-between"
        >
          <span>Women</span>
          {showWomenCategories ? <ChevronRight className="h-4 w-4 rotate-90" /> : <ChevronRight className="h-4 w-4" />}
        </button>

        {showWomenCategories && womenCategories.map((category) => (
          <Link
            key={category.slug || category.name}
            to={`/collection/${category.slug || category.name}`}
            className="text-sm text-gray-600 px-6 py-2 rounded hover:bg-gray-100 mb-1 block"
            onClick={() => setIsMenuOpen(false)}
          >
            {category.name}
          </Link>
        ))}
      </div>

      <Link
        to="/wishlist"
        className="text-base font-semibold px-3 py-3 rounded-md text-gray-900 hover:bg-gray-100 transition-colors"
        onClick={() => setIsMenuOpen(false)}
      >
        Wishlist
      </Link>

      {/* {[{ to: "/account/support", label: "Support Tickets" }].map((item) => (
        <Link
          key={item.to}
          to={item.to}
          className="text-base font-semibold px-3 py-3 rounded-md text-gray-900 hover:bg-gray-100 transition-colors"
          onClick={() => setIsMenuOpen(false)}
        >
          {item.label}
        </Link>
      ))} */}
    </div>
  </div>
)}
      </div>
    </nav>
    </>
  );
};
