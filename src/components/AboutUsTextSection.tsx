import React, { useState } from "react";
import A from "../assets/1.png";
import B from "../assets/2.png";
import C from "../assets/3.jpeg";
import D from "../assets/4.jpeg";

const AboutUsTextSection = () => {
  const [isReadMore, setIsReadMore] = useState(false);

  return (
    <div className="space-y-5 text-gray-200">
      <p className="text-sm lg:text-lg leading-relaxed">
        UNI10 is not a just another clothing brand.<br/>
It's a mindset. <br/>
       <span className="whitespace-nowrap text-[11px]">It started with an idea — to create something different.</span><br/>
<span className="text-[10px]">The market was already full of brands, but most felt the same.</span><br/>
<span className="text-[10px]">So we chose not to follow, but to experiment.</span>
      </p>

      {!isReadMore && (
        <button 
          onClick={() => setIsReadMore(true)}
          className="text-red-500 hover:text-red-400 font-semibold text-sm uppercase tracking-wider transition-colors duration-200 flex items-center gap-2"
        >
          Read More
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>
      )}

      {isReadMore && (
        <>
          <p className="text-[9px] lg:text-base leading-relaxed opacity-90">
            UNI10 is built for those who want to try something new, but hesitate.<br/>
<span className="text-[11px]">Don't worry — we're here.</span>
          </p>

          <p className="text-[10px] lg:text-base leading-relaxed opacity-90">
            We're building a brand that brings high-end, fashion-forward comfort and premium quality to everyday wardrobes—making elevated, trend-driven styles accessible without the premium  price tag.

          </p>

          <p className="text-xs lg:text-base leading-relaxed opacity-90">
           Every piece is more than just a design.<br/>
<span className="text-[10px]">It's a thought process — where streetwear reaches every wardrobe,<br/>
and you show up as your best self.</span>
          </p>
     
     <p className="text-xs lg:text-base leading-relaxed opacity-90">
          We don't chase perfection.<br/>
We represent what's real and raw.
          </p>

           <p className="text-xs lg:text-base leading-relaxed opacity-90">
          UNI10 is for those who think differently.<br/>
For those who don't follow rules — but break them.
          </p>

          <p className="text-[10px] lg:text-base leading-relaxed opacity-90">
          Every drop is an experiment — new, bold, and unpredictable.<br/>
<span className="text-xs">We don't chase trends</span>.<br/>
<span className="text-xs">We create them.</span>
          </p>

          <p className="text-xs lg:text-base leading-relaxed opacity-90">
          Every piece carries a story.<br/>
And every story creates a new direction.
          </p>
          <p className="text-sm lg:text-base leading-relaxed opacity-90">
          This is not just fashion.<br/>
This is UNI10.
          </p>

          
          {/* Mobile Image Gallery - Only shown when Read More is clicked */}
          <div className="lg:hidden w-full mt-6">
            <div className="relative rounded-3xl overflow-hidden shadow-2xl border-2 border-gray-800">
              {/* Image Grid */}
              <div className="grid grid-cols-4 gap-0 h-72">
                {/* Image 1 */}
                <div className="col-span-1 bg-gradient-to-br from-emerald-600 to-emerald-700 relative group ">
                  <img
                    src={A}
                    alt="UNI10 Collection 1"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent opacity-0 group-hover:opacity-40 transition-opacity"></div>
                </div>
                
                {/* Image 2 */}
                <div className="col-span-1 bg-gradient-to-br from-slate-600 to-slate-700 relative group">
                  <img
                    src={C}
                    alt="UNI10 Collection 2"
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent opacity-0 group-hover:opacity-40 transition-opacity"></div>
                </div>
                
                {/* Image 3 */}
                <div className="col-span-1 bg-gradient-to-br from-stone-500 to-stone-600 relative group">
                  <img
                    src={B}
                    alt="UNI10 Collection 3"
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent opacity-0 group-hover:opacity-40 transition-opacity"></div>
                </div>
                
                {/* Image 4 */}
                <div className="col-span-1 bg-gradient-to-br from-sky-400 to-sky-500 relative group">
                  <img
                    src={D}
                    alt="UNI10 Collection 4"
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent opacity-0 group-hover:opacity-40 transition-opacity"></div>
                </div>
              </div>
              
              {/* Bottom Banner */}
              {/* <div className="bg-gradient-to-r from-red-600 via-red-700 to-blue-700 text-white text-center py-4 relative overflow-hidden">
                <div className="absolute inset-0 bg-black opacity-20"></div>
                <h3 className="text-sm font-bold uppercase tracking-[0.15em] relative z-10">
                  PERFECT FOR ALL OCCASIONS
                </h3>
              </div> */}
            </div>
          </div>

          <button 
            onClick={() => setIsReadMore(false)}
            className="text-red-500 hover:text-red-400 font-semibold text-sm uppercase tracking-wider transition-colors duration-200 flex items-center gap-2 mt-4"
          >
            Read Less
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
            </svg>
          </button>
        </>
      )}
    </div>
  );
};

export default AboutUsTextSection;
