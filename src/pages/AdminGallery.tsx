import { useEffect, useState } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { Upload, Trash2, MapPin, Pencil } from 'lucide-react';
import { ApiGalleryImage, galleryApi } from '@/lib/api';
import { galleryImages as fallbackGalleryImages } from '@/data/galleryData';

type PendingUpload = {
  id: string;
  fileName: string;
  previewUrl: string;
  base64: string;
  caption: string;
};

const AdminGallery = () => {
  const [images, setImages] = useState<ApiGalleryImage[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [pendingUploads, setPendingUploads] = useState<PendingUpload[]>([]);
  const [editingImageId, setEditingImageId] = useState<string | null>(null);
  const [editingCaption, setEditingCaption] = useState('');

  const [formData, setFormData] = useState({
    caption: '',
    campus: 'BUET',
  });

  const fetchImages = async () => {
    try {
      const response = await galleryApi.list();
      setImages(response.images);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to load gallery images');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchImages();
  }, []);

  const mergedImages = [
    ...images,
    ...fallbackGalleryImages
      .filter((fallbackImage) => !images.some((apiImage) => apiImage.url === fallbackImage.url))
      .map((fallbackImage) => ({
        id: fallbackImage.id,
        caption: fallbackImage.caption,
        url: fallbackImage.url,
        category: fallbackImage.category,
        campus: fallbackImage.campus,
        date: fallbackImage.date,
        photographer: fallbackImage.photographer,
        tags: fallbackImage.tags || [],
        createdAt: fallbackImage.date,
        updatedAt: fallbackImage.date,
      })),
  ];

  const createImage = async (url: string, caption: string, campus: string) => {
    await galleryApi.create({
      caption,
      url,
      category: 'campus-life',
      campus,
      date: new Date().toISOString(),
    });
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    try {
      const nextPending: PendingUpload[] = [];
      for (const file of Array.from(files)) {
        const imageCaption = formData.caption.trim() || file.name.replace(/\.[^/.]+$/, '');
        const base64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = () => reject(new Error('Failed to read image'));
          reader.readAsDataURL(file);
        });
        nextPending.push({
          id: `${file.name}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          fileName: file.name,
          previewUrl: base64,
          base64,
          caption: imageCaption,
        });
      }
      setPendingUploads((prev) => [...prev, ...nextPending]);
      setFormData((prev) => ({ ...prev, caption: '' }));
      e.target.value = '';
      toast.success(`${nextPending.length} image(s) selected. Click Upload to publish.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to prepare images');
    }
  };

  const handlePendingCaptionChange = (pendingId: string, caption: string) => {
    setPendingUploads((prev) =>
      prev.map((item) => (item.id === pendingId ? { ...item, caption } : item))
    );
  };

  const handleRemovePending = (pendingId: string) => {
    setPendingUploads((prev) => prev.filter((item) => item.id !== pendingId));
  };

  const handleUploadPending = async () => {
    if (pendingUploads.length === 0) {
      toast.info('Select image first.');
      return;
    }

    setUploading(true);
    try {
      for (const item of pendingUploads) {
        await createImage(
          item.base64,
          item.caption.trim() || item.fileName.replace(/\.[^/.]+$/, ''),
          formData.campus
        );
      }
      await fetchImages();
      setPendingUploads([]);
      toast.success('Selected image(s) uploaded successfully');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to upload images');
    } finally {
      setUploading(false);
    }
  };

  const deleteImage = async (imageId: string) => {
    if (!window.confirm('Are you sure you want to delete this image?')) return;

    try {
      await galleryApi.remove(imageId);
      setImages((prev) => prev.filter((img) => img.id !== imageId));
      toast.success('Image deleted successfully');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to delete image');
    }
  };

  const startEditCaption = (image: ApiGalleryImage) => {
    setEditingImageId(image.id);
    setEditingCaption(image.caption);
  };

  const cancelEditCaption = () => {
    setEditingImageId(null);
    setEditingCaption('');
  };

  const saveEditCaption = async (imageId: string) => {
    const nextCaption = editingCaption.trim();
    if (!nextCaption) {
      toast.error('Photo name cannot be empty');
      return;
    }

    try {
      const response = await galleryApi.update(imageId, { caption: nextCaption });
      setImages((prev) => prev.map((img) => (img.id === imageId ? response.image : img)));
      toast.success('Photo name updated');
      cancelEditCaption();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to update photo name');
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Photo Gallery Management</h1>
          <p className="text-gray-600 mt-1">Upload and manage campus photos</p>
        </div>

        <Card className="border-gray-200 bg-gradient-to-br from-blue-50 to-indigo-50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Upload className="w-5 h-5" />
              Upload Photos
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <Label>Image Name/Title (optional)</Label>
                  <Input
                    value={formData.caption}
                    onChange={(e) => setFormData({ ...formData, caption: e.target.value })}
                    placeholder="Auto-filled from file name if empty"
                  />
                </div>
                <div>
                  <Label>Campus</Label>
                  <select
                    value={formData.campus}
                    onChange={(e) => setFormData({ ...formData, campus: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  >
                    <option value="BUET">BUET</option>
                    <option value="CUET">CUET</option>
                    <option value="KUET">KUET</option>
                    <option value="RUET">RUET</option>
                  </select>
                </div>
                <div />
              </div>

              <div>
                <Label>Upload from device</Label>
                <Input type="file" accept="image/*" multiple onChange={handleImageUpload} disabled={uploading} />
              </div>

              {pendingUploads.length > 0 && (
                <div className="space-y-3 rounded-lg border border-dashed border-blue-300 bg-blue-50 p-4">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium text-blue-900">
                      Selected photos ({pendingUploads.length}) - not uploaded yet
                    </p>
                    <Button
                      onClick={handleUploadPending}
                      disabled={uploading}
                      className="bg-blue-600 hover:bg-blue-700 text-white"
                    >
                      <Upload className="w-4 h-4 mr-2" />
                      {uploading ? 'Uploading...' : 'Upload'}
                    </Button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {pendingUploads.map((item) => (
                      <div key={item.id} className="rounded-lg border bg-white p-3 space-y-2">
                        <img src={item.previewUrl} alt={item.caption} className="h-28 w-full object-cover rounded-md" />
                        <Input
                          value={item.caption}
                          onChange={(e) => handlePendingCaptionChange(item.id, e.target.value)}
                          placeholder="Photo name"
                        />
                        <Button
                          variant="outline"
                          size="sm"
                          className="w-full"
                          onClick={() => handleRemovePending(item.id)}
                          disabled={uploading}
                        >
                          Remove
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="border-gray-200">
            <CardContent className="pt-6">
              <p className="text-gray-600 text-sm">Total Photos</p>
              <p className="text-3xl font-bold text-navy mt-2">{images.length}</p>
            </CardContent>
          </Card>

          <Card className="border-gray-200">
            <CardContent className="pt-6">
              <p className="text-gray-600 text-sm">Campus Photos</p>
              <p className="text-3xl font-bold text-blue-600 mt-2">
                {mergedImages.filter((img) => img.category === 'campus-life').length}
              </p>
            </CardContent>
          </Card>

          <Card className="border-gray-200">
            <CardContent className="pt-6">
              <p className="text-gray-600 text-sm">Event Photos</p>
              <p className="text-3xl font-bold text-success mt-2">
                {mergedImages.filter((img) => img.category === 'events').length}
              </p>
            </CardContent>
          </Card>
        </div>

        <div>
          <h2 className="text-xl font-semibold text-gray-900 mb-4">
            Gallery Photos ({mergedImages.length})
          </h2>
          {loading ? (
            <p className="text-center py-8 text-gray-500">Loading gallery...</p>
          ) : mergedImages.length === 0 ? (
            <Card className="border-gray-200 text-center py-12">
              <p className="text-gray-500">No photos found. Upload some photos to get started!</p>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {mergedImages.map((image) => (
                <Card key={image.id} className="border-gray-200 overflow-hidden hover:shadow-lg transition-shadow group">
                  {/**
                   * Fallback static images (from frontend assets) are not deletable via API.
                   */}
                  {(() => {
                    const isApiImage = images.some((apiImage) => apiImage.id === image.id);
                    return (
                  <div className="relative aspect-square bg-gray-100 overflow-hidden">
                    <img
                      src={image.url}
                      alt={image.caption}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors flex items-end p-3">
                      {isApiImage && (
                        <div className="w-full flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => startEditCaption(image)}
                            className="flex-1"
                          >
                            <Pencil className="w-4 h-4 mr-2" />
                            Edit
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => deleteImage(image.id)}
                            className="flex-1"
                          >
                            <Trash2 className="w-4 h-4 mr-2" />
                            Delete
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                    );
                  })()}

                  <CardContent className="p-3 space-y-2">
                    {images.some((apiImage) => apiImage.id === image.id) && editingImageId === image.id ? (
                      <div className="space-y-2">
                        <Input
                          value={editingCaption}
                          onChange={(e) => setEditingCaption(e.target.value)}
                          placeholder="Photo name"
                        />
                        <div className="flex gap-2">
                          <Button size="sm" className="flex-1" onClick={() => saveEditCaption(image.id)}>
                            Save
                          </Button>
                          <Button size="sm" variant="outline" className="flex-1" onClick={cancelEditCaption}>
                            Cancel
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <p className="font-semibold text-gray-900 text-sm line-clamp-2">{image.caption}</p>
                    )}
                    <div className="flex items-center gap-2 text-xs text-gray-600">
                      <MapPin className="w-3 h-3" />
                      <span className="bg-gray-100 text-gray-700 px-2 py-1 rounded">{image.campus}</span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
};

export default AdminGallery;
