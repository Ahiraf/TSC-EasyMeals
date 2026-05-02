import { ReactNode } from 'react';
import { Card, CardContent } from '@/components/ui/card';

interface StatCardProps {
  title: string;
  value: string | number;
  description?: string;
  icon?: ReactNode;
  trend?: { direction: 'up' | 'down'; value: string };
  color?: 'navy' | 'success' | 'warning' | 'danger';
}

const StatCard = ({ title, value, description, icon, trend, color = 'navy' }: StatCardProps) => {
  const colorClass = {
    navy: 'bg-navy/10 text-navy',
    success: 'bg-success/10 text-success',
    warning: 'bg-warning/10 text-warning',
    danger: 'bg-danger/10 text-danger',
  }[color];

  return (
    <Card className="border-gray-200 hover:shadow-md transition-shadow">
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <p className="text-sm font-medium text-gray-600 mb-1">{title}</p>
            <p className="text-3xl font-bold text-gray-900">{value}</p>
            {description && <p className="text-xs text-gray-500 mt-2">{description}</p>}
            {trend && (
              <p className={`text-xs mt-2 ${trend.direction === 'up' ? 'text-success' : 'text-danger'}`}>
                {trend.direction === 'up' ? '↑' : '↓'} {trend.value}
              </p>
            )}
          </div>
          {icon && <div className={`h-12 w-12 rounded-lg flex items-center justify-center ${colorClass}`}>{icon}</div>}
        </div>
      </CardContent>
    </Card>
  );
};

export default StatCard;
