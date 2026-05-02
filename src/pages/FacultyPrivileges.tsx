import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Header from '@/components/layout/Header';
import { getLocalUser } from '@/lib/auth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  CheckCircle,
  Clock,
  Users,
  MessageSquare,
  BarChart3,
  Shield,
  Zap,
  Gift,
  ChevronRight,
} from 'lucide-react';

const FacultyPrivileges = () => {
  const currentUser = getLocalUser();

  const privileges = [
    {
      id: 1,
      icon: CheckCircle,
      title: 'Faculty Verified Badge',
      description: 'Official verification through university email confirms your faculty status',
      features: ['Trust Badge on Profile', 'Enhanced Credibility', 'Priority Support'],
      status: 'verified',
      link: '/faculty/profile',
    },
    {
      id: 2,
      icon: Clock,
      title: 'Priority Dining Access',
      description: 'Reserve tables in advance with faculty-only time slots and shorter queues',
      features: ['Table Reservations', 'Faculty-Only Hours (until 10 PM)', 'Priority Seating'],
      status: 'active',
      link: '/faculty/reservations',
    },
    {
      id: 3,
      icon: Users,
      title: 'Quiet Dining Zone',
      description: 'Access low-noise seating areas designed for focused dining and discussion',
      features: ['Peaceful Environment', 'Small Group Tables', 'Reserved Seating'],
      status: 'active',
      link: '/faculty/reservations',
    },
    {
      id: 4,
      icon: Zap,
      title: 'Pre-Order & Scheduled Meals',
      description: 'Order meals ahead and choose exact pickup/dining time for convenience',
      features: ['Advance Ordering', 'Scheduled Meals', 'Time Slot Selection'],
      status: 'active',
      link: '/faculty/preorder',
    },
    {
      id: 5,
      icon: MessageSquare,
      title: 'Priority Feedback Channel',
      description: 'Direct feedback to admin with higher priority. Option for anonymous feedback',
      features: ['Priority Processing', 'Anonymous Reports', 'Issue Tracking'],
      status: 'active',
      link: '/faculty/feedback',
    },
    {
      id: 6,
      icon: BarChart3,
      title: 'Digital Billing & Receipts',
      description: 'Monthly dining summaries with exportable PDF bills for reimbursement',
      features: ['Monthly Summaries', 'PDF Export', 'Conditional Faculty Discounts'],
      status: 'active',
      link: '/faculty/billing',
    },
    {
      id: 7,
      icon: Zap,
      title: 'Smart Notifications',
      description: 'Meal ready alerts, crowd level notifications, and special menu updates',
      features: ['Meal Alerts', 'Crowd Tracking', 'Menu Notifications'],
      status: 'active',
      link: '/faculty/notifications',
    },
    {
      id: 8,
      icon: Users,
      title: 'Collaborative Dining',
      description: 'Host office hours dining or discussion sessions with student participation',
      features: ['Table for Discussion', 'Student Requests', 'Approval Control'],
      status: 'coming-soon',
      link: '#',
    },
    {
      id: 9,
      icon: Shield,
      title: 'Respect-Based Controls',
      description: 'Block/report inappropriate behavior and control who can interact with you',
      features: ['Block Users', 'Report Issues', 'Privacy Control'],
      status: 'active',
      link: '/faculty/settings',
    },
  ];

  const getStatusBadge = (status: string) => {
    if (status === 'verified') {
      return <Badge className="bg-navy/10 text-navy">Verified</Badge>;
    }
    if (status === 'active') {
      return <Badge className="bg-blue-100 text-blue-700">Active</Badge>;
    }
    return <Badge className="bg-gray-100 text-gray-700">Coming Soon</Badge>;
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Header isLoggedIn={true} userName={currentUser?.name || 'Faculty'} />

      <main className="container mx-auto px-4 py-8">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="mb-12">
            <h1 className="text-4xl font-bold text-navy mb-4">Faculty Privileges</h1>
            <p className="text-gray-600 text-lg">
              Explore all the premium features available exclusively to verified faculty members
            </p>
          </div>

          {/* Quick Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
            <Card className="bg-gradient-to-br from-navy/5 to-navy/10 border-navy/20">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-navy font-medium">Meal Discount</p>
                    <p className="text-3xl font-bold text-navy">10%</p>
                  </div>
                  <Gift className="w-12 h-12 text-navy opacity-20" />
                </div>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-blue-700 font-medium">Ordering Hours</p>
                    <p className="text-3xl font-bold text-blue-900">Until 10 PM</p>
                  </div>
                  <Clock className="w-12 h-12 text-blue-600 opacity-20" />
                </div>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-purple-700 font-medium">Total Features</p>
                    <p className="text-3xl font-bold text-purple-900">9+</p>
                  </div>
                  <Zap className="w-12 h-12 text-purple-600 opacity-20" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Privileges Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {privileges.map((privilege) => {
              const IconComponent = privilege.icon;
              const isComingSoon = privilege.status === 'coming-soon';

              return (
                <Card
                  key={privilege.id}
                  className={`hover:shadow-lg transition-all border-2 ${
                    isComingSoon ? 'opacity-75' : 'hover:border-navy/30'
                  }`}
                >
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <IconComponent className="w-8 h-8 text-navy" />
                      {getStatusBadge(privilege.status)}
                    </div>
                  </CardHeader>
                  <CardContent>
                    <h3 className="font-bold text-lg text-navy mb-2">{privilege.title}</h3>
                    <p className="text-sm text-gray-600 mb-4">{privilege.description}</p>

                    {/* Features List */}
                    <ul className="space-y-2 mb-6">
                      {privilege.features.map((feature, idx) => (
                        <li key={idx} className="flex items-center gap-2 text-sm text-gray-700">
                          <CheckCircle className="w-4 h-4 text-navy" />
                          {feature}
                        </li>
                      ))}
                    </ul>

                    {!isComingSoon ? (
                      <Button
                        variant="outline"
                        className="w-full border-navy/30 text-navy hover:bg-navy/5"
                        asChild
                      >
                        <Link to={privilege.link}>
                          Explore
                          <ChevronRight className="w-4 h-4 ml-2" />
                        </Link>
                      </Button>
                    ) : (
                      <Button variant="outline" className="w-full" disabled>
                        Coming Soon
                      </Button>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {/* Benefits Summary */}
          <Card className="mt-12 bg-navy/5 border-navy/20">
            <CardHeader>
              <CardTitle className="flex items-center gap-3 text-navy">
                <CheckCircle className="w-6 h-6" />
                Why These Privileges Matter
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h4 className="font-semibold text-navy mb-2">For Your Convenience</h4>
                  <ul className="space-y-2 text-sm text-gray-700">
                    <li>✓ Save time with pre-orders between classes</li>
                    <li>✓ Extended hours fit your busy schedule</li>
                    <li>✓ Skip the queues with priority seating</li>
                    <li>✓ 10% off on meal orders with 5 unique items</li>
                  </ul>
                </div>
                <div>
                  <h4 className="font-semibold text-navy mb-2">For Your Wellbeing</h4>
                  <ul className="space-y-2 text-sm text-gray-700">
                    <li>✓ Quiet zones for peaceful dining</li>
                    <li>✓ Easy expense tracking & digital receipts</li>
                    <li>✓ Direct channel to management</li>
                    <li>✓ Safety controls & respectful environment</li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
};

export default FacultyPrivileges;
