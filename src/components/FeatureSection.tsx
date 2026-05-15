import React from 'react';
import { Truck, Lock, RefreshCcw, Headphones } from "lucide-react";

export const FeatureSection = () => {
  return (
    <section className="container mx-auto px-4 py-6 sm:py-12">
      <div className="border-t border-b border-red-600 py-4 sm:py-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-8 items-center">
        <div className="flex items-center space-x-3 sm:space-x-4">
          <div className="flex-shrink-0 flex items-center justify-center">
            <Truck className="h-4 w-4 sm:h-6 sm:w-6 text-red-600" />
          </div>
          <div className="flex flex-col justify-center">
            <h3 className="text-sm sm:text-lg font-bold text-gray-900 leading-tight">Free Shipping</h3>
            <p className="text-xs sm:text-sm text-gray-600 leading-tight">Free shipping on all order above 2000</p>
          </div>
        </div>

        <div className="flex items-center space-x-3 sm:space-x-4">
          <div className="flex-shrink-0 flex items-center justify-center">
            <Lock className="h-4 w-4 sm:h-6 sm:w-6 text-red-600" />
          </div>
          <div className="flex flex-col justify-center">
            <h3 className="text-sm sm:text-lg font-bold text-gray-900 leading-tight">Security Payment</h3>
            <p className="text-xs sm:text-sm text-gray-600 leading-tight">Hastle Free Payment</p>
          </div>
        </div>

        <div className="flex items-center space-x-3 sm:space-x-4">
          <div className="flex-shrink-0 flex items-center justify-center">
            <RefreshCcw className="h-4 w-4 sm:h-6 sm:w-6 text-red-600" />
          </div>
          <div className="flex flex-col justify-center">
            <h3 className="text-sm sm:text-lg font-bold text-gray-900 leading-tight">7-Days Return</h3>
            <p className="text-xs sm:text-sm text-gray-600 leading-tight">Simply return the product within 7 days of delivery for an exchange or refund.</p>
          </div>
        </div>

        <div className="flex items-center space-x-3 sm:space-x-4">
          <div className="flex-shrink-0 flex items-center justify-center">
            <Headphones className="h-4 w-4 sm:h-6 sm:w-6 text-red-600" />
          </div>
          <div className="flex flex-col justify-center">
            <h3 className="text-sm sm:text-lg font-bold text-gray-900 leading-tight">24/7 Support</h3>
            <p className="text-xs sm:text-sm text-gray-600 leading-tight">Only Business Days</p>
          </div>
        </div>
      </div>
    </section>
  );
}