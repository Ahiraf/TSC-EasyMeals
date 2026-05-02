import { Mail, Phone } from 'lucide-react';

const Footer = () => {
  return (
    <footer className="bg-slate-900 text-white py-8 mt-16">
      <div className="container mx-auto px-4">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pb-6 border-b border-slate-700">
            <div>
              <h3 className="text-lg font-semibold mb-2">About EasyMeals</h3>
              <p className="text-slate-300 text-sm">
                A comprehensive university dining management system providing seamless meal ordering and reservation services across campuses.
              </p>
            </div>
            
            <div>
              <h3 className="text-lg font-semibold mb-4">Contact Us</h3>
              <div className="space-y-2">
                <div className="flex items-center gap-3">
                  <Phone className="w-4 h-4 text-blue-400" />
                  <a href="tel:01881730020" className="text-slate-300 hover:text-white transition-colors text-sm">
                    01881730020
                  </a>
                </div>
                <div className="flex items-center gap-3">
                  <Mail className="w-4 h-4 text-blue-400" />
                  <a href="mailto:fariham40@gmail.com" className="text-slate-300 hover:text-white transition-colors text-sm">
                    fariham40@gmail.com
                  </a>
                </div>
              </div>
            </div>
          </div>

          <div className="pt-6 text-center text-slate-400 text-sm">
            <p className="mb-1">
              Developed by: <span className="font-semibold text-white">CSE Department, CUET</span>
            </p>
            <p>
              © {new Date().getFullYear()} EasyMeals University. All rights reserved.
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
