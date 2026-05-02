import { Link } from 'react-router-dom';
import Footer from '@/components/layout/Footer';
import { Button } from '@/components/ui/button';
import { 
  UtensilsCrossed, 
  ChevronRight
} from 'lucide-react';

const institutionList = [
  {
    name: 'BUET',
    description: 'Bangladesh University of Engineering and Technology',
    logo: '/image/gallery/buet-logo.png',
    alt: 'BUET logo',
  },
  {
    name: 'CUET',
    description: 'Chittagong University of Engineering and Technology',
    logo: '/image/gallery/cuet-logo.png',
    alt: 'CUET logo',
  },
  {
    name: 'KUET',
    description: 'Khulna University of Engineering and Technology',
    logo: '/image/gallery/kuet-logo.png',
    alt: 'KUET logo',
  },
  {
    name: 'RUET',
    description: 'Rajshahi University of Engineering and Technology',
    logo: '/image/gallery/ruet-logo.png',
    alt: 'RUET logo',
  },
];

const Landing = () => {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full bg-white/95 backdrop-blur-xl border-b border-gray-200">
        <div className="container mx-auto px-4">
          <div className="flex h-16 items-center justify-between">
            <Link to="/" className="flex items-center gap-3 group">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-navy text-white shadow-sm">
                <UtensilsCrossed className="h-5 w-5" />
              </div>
              <div>
                <span className="text-xl font-bold text-navy">TSC Dining</span>
                <p className="text-xs text-gray-600 font-medium">Engineering Institutions</p>
              </div>
            </Link>

            <div className="flex items-center gap-3">
              <Button variant="ghost" className="text-gray-700 hover:text-navy" asChild>
                <Link to="/login">Portal Access</Link>
              </Button>
              <Button className="bg-navy text-white hover:bg-navy/90" asChild>
                <Link to="/signup">Registration</Link>
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative py-24 lg:py-32 bg-gradient-to-br from-slate-50 to-gray-100">
        <div className="container mx-auto px-4 relative">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <div className="text-center lg:text-left">
              <h1 className="text-4xl lg:text-6xl font-bold text-navy mb-6 leading-tight">
                Teacher-Student Centre{' '}
                <span className="text-gray-900">Dining Services</span>
              </h1>
              
              <p className="text-lg text-gray-700 mb-8 max-w-2xl mx-auto lg:mx-0 leading-relaxed">
                Dining service for Bangladesh's engineering institutions. 
                Reserved meal service for BUET, CUET, KUET, and RUET students and faculty.
              </p>

              <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
                <Button className="bg-navy text-white hover:bg-navy/90 px-8 py-3" size="lg" asChild>
                  <Link to="/signup">
                    Access Dining Portal
                    <ChevronRight className="w-5 h-5 ml-2" />
                  </Link>
                </Button>
                <Button variant="outline" className="border-navy text-navy hover:bg-navy/10 px-8 py-3" size="lg" asChild>
                  <Link to="/menu">View Menu</Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Institutions Section */}
      <section className="py-20 bg-white">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl lg:text-4xl font-bold text-navy mb-4">
              Engineering Institutions
            </h2>
            <p className="text-lg text-gray-600 max-w-3xl mx-auto">
              TSC Dining Services available at Bangladesh's engineering universities
            </p>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 max-w-6xl mx-auto">
            {institutionList.map((institution) => (
              <div key={institution.name} className="text-center p-8 bg-slate-50 rounded-xl border border-gray-200 hover:border-navy/30 hover:shadow-lg transition-all duration-300">
                <div className="w-16 h-16 mx-auto mb-6 rounded-full flex items-center justify-center bg-white shadow-sm overflow-hidden">
                  <img
                    src={institution.logo}
                    alt={institution.alt}
                    className="h-full w-full object-contain"
                    loading="lazy"
                  />
                </div>
                <h3 className="font-bold text-navy text-xl mb-2">{institution.name}</h3>
                <p className="text-sm text-gray-600 leading-relaxed">{institution.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Access Section */}
      <section className="py-20 bg-navy text-white">
        <div className="container mx-auto px-4">
          <div className="text-center max-w-4xl mx-auto">
            <h2 className="text-3xl lg:text-4xl font-bold mb-6">
              Access Your Dining Portal
            </h2>
            <p className="text-lg text-white/90 mb-12 leading-relaxed">
              TSC Dining Services provides meal reservations for engineering students 
              and faculty of BUET, CUET, KUET, and RUET
            </p>
            <div className="flex flex-col sm:flex-row gap-6 justify-center">
              <Button className="bg-white text-navy hover:bg-gray-100 px-8 py-4 text-lg font-semibold" asChild>
                <Link to="/signup">
                  Registration
                  <ChevronRight className="w-5 h-5 ml-2" />
                </Link>
              </Button>
              <Button variant="outline" className="border-white text-white hover:bg-white hover:text-navy px-8 py-4 text-lg font-semibold" asChild>
                <Link to="/login">Portal Access</Link>
              </Button>
            </div>
            
            <div className="mt-12 pt-12 border-t border-white/20">
              <p className="text-sm text-white/70">
                Available to students, faculty, and staff of BUET, CUET, KUET, and RUET
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <Footer />
    </div>
  );
};

export default Landing;
