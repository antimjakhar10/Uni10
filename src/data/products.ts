
import hoddiesImg from "@/assets/hoddies.jpeg";


import vVideo from "@/assets/V.mp4";
export interface Product {
  id: string;
  name: string;
  price: number;
  category: string;
  description: string;
  image: string;
  images: string[];
  video?: string;
  sizes: string[];
  colors: string[];
}

export const products: Product[] = [
  {
    id: "1",
    name: "UNI10 Collection",
    price: 3499,
    category: "All",
    description: "Premium streetwear collection featuring exclusive designs. Made from high-quality materials for ultimate comfort and style.",
    image: hoddiesImg,
    images: [hoddiesImg],
    video: vVideo,
    sizes: ["S", "M", "L", "XL"],
    colors: ["Black"],
  }
];
