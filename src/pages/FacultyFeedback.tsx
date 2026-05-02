import { useEffect, useState } from 'react';
import Header from '@/components/layout/Header';
import { getLocalUser } from '@/lib/auth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Plus,
  MessageSquare,
  AlertCircle,
  CheckCircle,
  Clock,
  TrendingUp,
} from 'lucide-react';
import { facultyApi, ApiFacultyFeedback } from '@/lib/api';
import { toast } from 'sonner';

const FacultyFeedback = () => {
  const currentUser = getLocalUser();
  const [feedbackList, setFeedbackList] = useState<ApiFacultyFeedback[]>([]);
  const [loading, setLoading] = useState(true);
  const [isOpen, setIsOpen] = useState(false);
  const [formData, setFormData] = useState({
    feedbackType: 'suggestion' as 'suggestion' | 'complaint' | 'praise' | 'bug-report',
    category: 'food-quality' as 'food-quality' | 'cleanliness' | 'service' | 'pricing' | 'menu' | 'facility' | 'other',
    subject: '',
    description: '',
    isAnonymous: false,
  });

  useEffect(() => {
    loadFeedback();
  }, []);

  const loadFeedback = async () => {
    try {
      const response = await facultyApi.getFeedbackHistory();
      setFeedbackList(response.feedback);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to load feedback');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.subject || !formData.description) {
      toast.error('Please fill in all required fields');
      return;
    }

    try {
      await facultyApi.submitFeedback({
        feedbackType: formData.feedbackType,
        category: formData.category,
        subject: formData.subject,
        description: formData.description,
        isAnonymous: formData.isAnonymous,
      });

      toast.success('Feedback submitted successfully!');
      setIsOpen(false);
      setFormData({
        feedbackType: 'suggestion',
        category: 'food-quality',
        subject: '',
        description: '',
        isAnonymous: false,
      });
      await loadFeedback();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to submit feedback');
    }
  };

  const getTypeBadge = (type: string) => {
    const colors: Record<string, string> = {
      suggestion: 'bg-blue-100 text-blue-700',
      complaint: 'bg-red-100 text-red-700',
      praise: 'bg-green-100 text-green-700',
      'bug-report': 'bg-orange-100 text-orange-700',
    };
    return <Badge className={colors[type] || 'bg-gray-100'}>{type}</Badge>;
  };

  const getStatusBadge = (status: string) => {
    const colors: Record<string, string> = {
      open: 'bg-yellow-100 text-yellow-700',
      'in-progress': 'bg-blue-100 text-blue-700',
      resolved: 'bg-green-100 text-green-700',
      closed: 'bg-gray-100 text-gray-700',
    };
    return <Badge className={colors[status] || 'bg-gray-100'}>{status}</Badge>;
  };

  const getPriorityBadge = (priority: string) => {
    const colors: Record<string, string> = {
      low: 'bg-gray-100 text-gray-700',
      medium: 'bg-yellow-100 text-yellow-700',
      high: 'bg-red-100 text-red-700',
    };
    return <Badge variant="outline" className={colors[priority]}>{priority}</Badge>;
  };

  const stats = {
    total: feedbackList.length,
    open: feedbackList.filter(f => f.status === 'open').length,
    resolved: feedbackList.filter(f => f.status === 'resolved').length,
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Header isLoggedIn={true} userName={currentUser?.name || 'Faculty'} />

      <main className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-3xl font-bold text-navy mb-2">Priority Feedback Channel</h1>
              <p className="text-gray-600">Direct communication with management for issues and suggestions</p>
            </div>
            <Dialog open={isOpen} onOpenChange={setIsOpen}>
              <DialogTrigger asChild>
                <Button className="bg-navy hover:bg-navy">
                  <Plus className="w-4 h-4 mr-2" />
                  Send Feedback
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-md">
                <DialogHeader>
                  <DialogTitle>Submit Feedback</DialogTitle>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label className="text-sm font-medium">Feedback Type *</label>
                    <select
                      value={formData.feedbackType}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          feedbackType: e.target.value as 'suggestion' | 'complaint' | 'praise' | 'bug-report',
                        })
                      }
                      className="w-full border rounded-lg p-2 mt-1"
                    >
                      <option value="suggestion">💡 Suggestion</option>
                      <option value="complaint">⚠️ Complaint</option>
                      <option value="praise">👍 Praise</option>
                      <option value="bug-report">🐛 Bug Report</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-sm font-medium">Category *</label>
                    <select
                      value={formData.category}
                      onChange={(e) =>
                        setFormData({ ...formData, category: e.target.value })
                      }
                      className="w-full border rounded-lg p-2 mt-1"
                    >
                      <option value="food-quality">Food Quality</option>
                      <option value="cleanliness">Cleanliness</option>
                      <option value="service">Service</option>
                      <option value="pricing">Pricing</option>
                      <option value="menu">Menu</option>
                      <option value="facility">Facility</option>
                      <option value="other">Other</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-sm font-medium">Subject *</label>
                    <input
                      type="text"
                      value={formData.subject}
                      onChange={(e) =>
                        setFormData({ ...formData, subject: e.target.value })
                      }
                      placeholder="Brief subject"
                      className="w-full border rounded-lg p-2 mt-1"
                      required
                    />
                  </div>

                  <div>
                    <label className="text-sm font-medium">Description *</label>
                    <textarea
                      value={formData.description}
                      onChange={(e) =>
                        setFormData({ ...formData, description: e.target.value })
                      }
                      placeholder="Provide details..."
                      className="w-full border rounded-lg p-2 mt-1 resize-none"
                      rows={4}
                      required
                    />
                  </div>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.isAnonymous}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          isAnonymous: e.target.checked,
                        })
                      }
                    />
                    <span className="text-sm">Submit anonymously</span>
                  </label>

                  <Button type="submit" className="w-full bg-navy hover:bg-navy">
                    Submit Feedback
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-4 mb-8">
            <Card>
              <CardContent className="p-4">
                <p className="text-sm text-gray-600">Total Feedback</p>
                <p className="text-2xl font-bold text-navy">{stats.total}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-sm text-gray-600">Open Issues</p>
                <p className="text-2xl font-bold text-yellow-900">{stats.open}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-sm text-gray-600">Resolved</p>
                <p className="text-2xl font-bold text-green-900">{stats.resolved}</p>
              </CardContent>
            </Card>
          </div>

          {/* Feedback List */}
          {loading ? (
            <div className="text-center py-12 text-gray-600">Loading feedback...</div>
          ) : feedbackList.length === 0 ? (
            <Card className="text-center py-12">
              <MessageSquare className="w-12 h-12 mx-auto text-gray-400 mb-4" />
              <p className="text-gray-600 mb-4">No feedback yet</p>
              <p className="text-sm text-gray-500">Share your thoughts and help us improve</p>
            </Card>
          ) : (
            <div className="space-y-4">
              {feedbackList.map((feedback) => (
                <Card key={feedback.id} className="hover:shadow-lg transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex gap-2 flex-wrap">
                        {getTypeBadge(feedback.feedbackType)}
                        {getStatusBadge(feedback.status)}
                        {getPriorityBadge(feedback.priority)}
                        {feedback.isAnonymous && (
                          <Badge variant="outline" className="bg-purple-50">🔒 Anonymous</Badge>
                        )}
                      </div>
                    </div>

                    <h3 className="font-bold text-lg text-gray-900 mb-2">{feedback.subject}</h3>
                    <p className="text-gray-700 mb-4">{feedback.description}</p>

                    <div className="grid grid-cols-2 gap-4 text-sm text-gray-600 mb-4">
                      <div>Category: <span className="font-medium">{feedback.category}</span></div>
                      <div>Submitted: <span className="font-medium">
                        {new Date(feedback.createdAt).toLocaleDateString()}
                      </span></div>
                    </div>

                    {feedback.adminResponse && (
                      <div className="mt-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
                        <p className="text-sm font-semibold text-blue-900 mb-2">Admin Response:</p>
                        <p className="text-sm text-blue-800">{feedback.adminResponse.response}</p>
                        <p className="text-xs text-blue-700 mt-2">
                          {feedback.adminResponse.respondedAt && 
                            new Date(feedback.adminResponse.respondedAt).toLocaleDateString()}
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default FacultyFeedback;
