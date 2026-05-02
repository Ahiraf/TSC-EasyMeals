import { GalleryImage, University, GalleryCategory, CampusInfo } from '@/types/gallery';

export const campuses: CampusInfo[] = [
  {
    id: 'BUET',
    name: 'BUET',
    fullName: 'Bangladesh University of Engineering and Technology',
    location: 'Dhaka',
    tscName: 'Teacher-Student Centre',
    description: 'Premier engineering university with vibrant campus life',
    totalImages: 5
  },
  {
    id: 'CUET',
    name: 'CUET',
    fullName: 'Chittagong University of Engineering and Technology',
    location: 'Chattogram',
    tscName: 'Teacher-Student Centre',
    description: 'Hillside campus with engineering excellence',
    totalImages: 9
  },
  {
    id: 'KUET',
    name: 'KUET',
    fullName: 'Khulna University of Engineering and Technology',
    location: 'Khulna',
    tscName: 'Teacher-Student Centre',
    description: 'Coastal engineering hub with innovative spirit',
    totalImages: 5
  },
  {
    id: 'RUET',
    name: 'RUET',
    fullName: 'Rajshahi University of Engineering and Technology',
    location: 'Rajshahi',
    tscName: 'Teacher-Student Centre',
    description: 'Historic city with modern engineering education',
    totalImages: 5
  }
];

export const galleryImages: GalleryImage[] = [
  // BUET Images - 5 photos
  {
    id: 'buet-1',
    url: '/image/gallery/kuet-1.jpg',
    caption: 'Cultural Festival Celebration',
    category: 'events',
    campus: 'BUET',
    date: '2024-03-15',
    photographer: 'TSC Photography Club',
    tags: ['festival', 'cultural', 'students']
  },
  {
    id: 'buet-2',
    url: '/image/gallery/kuet-2.jpg',
    caption: 'Students at TSC Cafeteria',
    category: 'student-life',
    campus: 'BUET',
    date: '2024-02-20',
    photographer: 'Ahmed Rahman',
    tags: ['cafeteria', 'lunch', 'friends']
  },
  {
    id: 'buet-3',
    url: '/image/gallery/kuet-3.jpg',
    caption: 'Sunset from TSC Rooftop',
    category: 'campus-life',
    campus: 'BUET',
    date: '2024-01-10',
    photographer: 'Sarah Islam',
    tags: ['sunset', 'architecture', 'rooftop']
  },
  {
    id: 'buet-4',
    url: '/image/gallery/kuet-4.jpg',
    caption: 'Convocation Ceremony',
    category: 'graduation',
    campus: 'BUET',
    date: '2024-01-25',
    photographer: 'University Media',
    tags: ['convocation', 'graduation', 'ceremony']
  },
  {
    id: 'buet-5',
    url: '/image/gallery/kuet-5.jpg',
    caption: 'Cricket Tournament',
    category: 'sports',
    campus: 'BUET',
    date: '2024-02-15',
    photographer: 'Sports Club',
    tags: ['cricket', 'tournament', 'sports']
  },

  // CUET Images - 5 photos
  {
    id: 'cuet-1',
    url: '/image/gallery/cuet-1.jpeg',
    caption: 'CUET TSC Cafeteria',
    category: 'campus-life',
    campus: 'CUET',
    date: '2026-04-21',
    photographer: 'CUET',
    tags: ['tsc', 'cafeteria', 'cuet']
  },
  {
    id: 'cuet-2',
    url: '/image/gallery/cuet-2.jpeg',
    caption: 'CUET Walkway',
    category: 'campus-life',
    campus: 'CUET',
    date: '2026-04-21',
    photographer: 'CUET',
    tags: ['walkway', 'campus', 'cuet']
  },
  {
    id: 'cuet-3',
    url: '/image/gallery/cuet-3.jpeg',
    caption: 'CUET Institute Building',
    category: 'campus-life',
    campus: 'CUET',
    date: '2026-04-21',
    photographer: 'CUET',
    tags: ['institute', 'architecture', 'cuet']
  },
  {
    id: 'cuet-4',
    url: '/image/gallery/cuet-4.jpeg',
    caption: 'CUET Monument',
    category: 'cultural',
    campus: 'CUET',
    date: '2026-04-21',
    photographer: 'CUET',
    tags: ['monument', 'heritage', 'cuet']
  },
  {
    id: 'cuet-5',
    url: '/image/gallery/kuet-5.jpg',
    caption: 'Graduation Ceremony',
    category: 'graduation',
    campus: 'CUET',
    date: '2024-01-20',
    photographer: 'University Media',
    tags: ['graduation', 'ceremony', 'achievement']
  },

  // KUET Images - 5 photos
  {
    id: 'kuet-1',
    url: '/image/gallery/kuet-1.jpg',
    caption: 'Technical Workshop',
    category: 'academic',
    campus: 'KUET',
    date: '2024-02-10',
    photographer: 'Technical Club',
    tags: ['workshop', 'technical', 'innovation']
  },
  {
    id: 'kuet-2',
    url: '/image/gallery/kuet-2.jpg',
    caption: 'Library Study Session',
    category: 'academic',
    campus: 'KUET',
    date: '2024-03-01',
    photographer: 'Library Committee',
    tags: ['study', 'library', 'education']
  },
  {
    id: 'kuet-3',
    url: '/image/gallery/kuet-3.jpg',
    caption: 'Coastal Campus View',
    category: 'cultural',
    campus: 'KUET',
    date: '2024-01-12',
    photographer: 'Nature Club',
    tags: ['coastal', 'nature', 'architecture']
  },
  {
    id: 'kuet-4',
    url: '/image/gallery/kuet-4.jpg',
    caption: 'Cultural Night',
    category: 'cultural',
    campus: 'KUET',
    date: '2024-02-28',
    photographer: 'Cultural Club',
    tags: ['cultural', 'night', 'celebration']
  },
  {
    id: 'kuet-5',
    url: '/image/gallery/kuet-5.jpg',
    caption: 'Sports Competition',
    category: 'sports',
    campus: 'KUET',
    date: '2024-01-25',
    photographer: 'Sports Department',
    tags: ['sports', 'competition', 'athletics']
  },

  // RUET Images - 5 photos
  {
    id: 'ruet-1',
    url: '/image/gallery/kuet-1.jpg',
    caption: 'Student Orientation',
    category: 'events',
    campus: 'RUET',
    date: '2024-01-15',
    photographer: 'Student Affairs',
    tags: ['orientation', 'new-students', 'program']
  },
  {
    id: 'ruet-2',
    url: '/image/gallery/kuet-2.jpg',
    caption: 'Campus Photography',
    category: 'cultural',
    campus: 'RUET',
    date: '2024-02-18',
    photographer: 'Campus Photography',
    tags: ['cafeteria', 'students', 'daily-life']
  },
  {
    id: 'ruet-3',
    url: '/image/gallery/kuet-3.jpg',
    caption: 'Architecture Tour',
    category: 'cultural',
    campus: 'RUET',
    date: '2024-01-08',
    photographer: 'Architecture Club',
    tags: ['architecture', 'historic', 'campus']
  },
  {
    id: 'ruet-4',
    url: '/image/gallery/kuet-4.jpg',
    caption: 'Research Symposium',
    category: 'academic',
    campus: 'RUET',
    date: '2024-02-22',
    photographer: 'Research Club',
    tags: ['research', 'symposium', 'innovation']
  },
  {
    id: 'ruet-5',
    url: '/image/gallery/kuet-5.jpg',
    caption: 'Convocation Ceremony',
    category: 'graduation',
    campus: 'RUET',
    date: '2024-01-30',
    photographer: 'University Media',
    tags: ['convocation', 'graduation', 'celebration']
  }
];
