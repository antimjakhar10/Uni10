import React from "react";

// Import images for production compatibility
import p1Image from "../assets/p1.jpeg";
import p2Image from "../assets/p2.jpeg";
import p3Image from "../assets/p3.jpeg";
import p4Image from "../assets/p4.jpeg";
import about1 from "../assets/about1.jpg";
import A from "../assets/1.png";
import B from "../assets/2.png";
import C from "../assets/3.jpeg";
import D from "../assets/4.jpeg";
import { Plane, Luggage, Package, Feather, Home } from "lucide-react";
import AboutUsTextSection from "./AboutUsTextSection";

const AboutUsSection = () => {
  return (
    <section className="bg-gradient-to-br  from-gray-900 via-black to-gray-800 text-white py-12 lg:py-20 relative overflow-hidden" 
             style={{
               backgroundImage: 'url(/bg.jpeg)',
               backgroundSize: 'cover',
               backgroundPosition: 'center',
               backgroundRepeat: 'no-repeat'
             }}>
      {/* Semi-transparent overlay for better text readability */}
      <div className="absolute inset-0 bg-black bg-opacity-60"></div>
      {/* Decorative Elements */}

      <div className="absolute bottom-0 right-0 w-48 h-48 bg-red-600 rounded-tl-full opacity-10"></div>
      <div className="absolute top-1/3 right-1/4 w-32 h-32 bg-blue-600 rounded-full opacity-5"></div>
      
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="flex flex-col lg:flex-row items-start justify-between gap-12 lg:gap-16">
          {/* Left Section: Text and Features */}
          <div className="lg:w-[48%] w-full space-y-6">
            <div className="inline-block">
              
              <h2 className="text-4xl lg:text-5xl font-bold tracking-tight bg-gradient-to-r from-white to-gray-300 bg-clip-text text-transparent">
                OUR STORY
              </h2>
               <div className="w-34 h-[2px] bg-red-600 mt-3 rounded-full ml-6 mr-7"></div>
            </div>

            <AboutUsTextSection />
          </div>

          {/* Right Section: Image Gallery - Hidden on mobile, always shown on desktop */}
          <div className="hidden lg:block lg:w-[48%] w-full">
            <div className="relative rounded-3xl overflow-hidden shadow-2xl border-2 border-gray-800">
              {/* Image Grid */}
              <div className="grid grid-cols-4 gap-0 h-72 lg:h-96">
                {/* Image 1 */}
                <div className="col-span-1 bg-gradient-to-br from-emerald-600 to-emerald-700 relative group ">
                  <img
                    src={A}
                    alt="UNI10 Collection 1"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent opacity-0 group-hover:opacity-40 transition-opacity"></div>
                </div>
                
                {/* Image 2 */}
                <div className="col-span-1 bg-gradient-to-br from-slate-600 to-slate-700 relative group">
                  <img
                    src={C}
                    alt="UNI10 Collection 2"
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent opacity-0 group-hover:opacity-40 transition-opacity"></div>
                </div>
                
                {/* Image 3 */}
                <div className="col-span-1 bg-gradient-to-br from-stone-500 to-stone-600 relative group">
                  <img
                    src={B}
                    alt="UNI10 Collection 3"
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent opacity-0 group-hover:opacity-40 transition-opacity"></div>
                </div>
                
                {/* Image 4 */}
                <div className="col-span-1 bg-gradient-to-br from-sky-400 to-sky-500 relative group">
                  <img
                    src={D}
                    alt="UNI10 Collection 4"
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent opacity-0 group-hover:opacity-40 transition-opacity"></div>
                </div>
              </div>
              
              {/* Bottom Banner */}
              {/* <div className="bg-gradient-to-r from-red-600 via-red-700 to-blue-700 text-white text-center py-4 lg:py-5 relative overflow-hidden">
                <div className="absolute inset-0 bg-black opacity-20"></div>
                <h3 className="text-sm lg:text-xl font-bold uppercase tracking-[0.15em] lg:tracking-[0.25em] relative z-10">
                  PERFECT FOR ALL OCCASIONS
                </h3>
              </div> */}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default AboutUsSection;