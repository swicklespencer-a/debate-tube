// HomeWatch.jsx - Main video content page for browsing and watching debate recordings
import React, { useState, useEffect } from 'react';
import { auth, db, storage } from '../../firebase';
import {
  collection,
  query,
  where,
  getDocs,
  doc,
  deleteDoc,
  getDoc,
  updateDoc,
  increment
} from 'firebase/firestore';
import { ref as storageRef, deleteObject } from 'firebase/storage';
import WatchUploadForm from './WatchUploadForm';

export default function HomeWatch() {
  const [currentUser, setCurrentUser] = useState(null);
  const [hasUploaded, setHasUploaded] = useState(false);
  const [videos, setVideos] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [showUploadForm, setShowUploadForm] = useState(false);
  const [viewedVideos, setViewedVideos] = useState(new Set());

  useEffect(() => auth.onAuthStateChanged(u => setCurrentUser(u)), []);

  useEffect(() => {
    if (!currentUser) return;
    (async () => {
      const snap = await getDocs(
        query(
          collection(db, 'watchUploads'),
          where('uploaderId', '==', currentUser.uid)
        )
      );
      setHasUploaded(snap.size > 0);
    })();
  }, [currentUser]);

  useEffect(() => {
    if (!hasUploaded) return;
    (async () => {
      const snap = await getDocs(collection(db, 'watchUploads'));
      const arr = snap.docs
        .map(d => ({ id: d.id, ...d.data() }))
        .sort(
          (a, b) =>
            (b.uploadedAt?.seconds || 0) - (a.uploadedAt?.seconds || 0)
        );

      const videosWithNames = await Promise.all(
        arr.map(async (video) => {
          try {
            const userDoc = await getDoc(doc(db, 'users', video.uploaderId));
            const userData = userDoc.data();
            
            if (video.viewCount === undefined) {
              await updateDoc(doc(db, 'watchUploads', video.id), {
                viewCount: 0
              }).catch(err => console.log('Could not initialize view count:', err));
            }
            
            return {
              ...video,
              uploaderName: userData?.fullName || video.uploaderName || 'Unknown User',
              viewCount: video.viewCount || 0
            };
          } catch (error) {
            console.error('Error fetching user data:', error);
            return { ...video, viewCount: video.viewCount || 0 };
          }
        })
      );
      setVideos(videosWithNames);
    })();
  }, [hasUploaded, showUploadForm]);

  async function handleVideoPlay(videoId) {
    if (viewedVideos.has(videoId) || !currentUser) return;
    
    try {
      await updateDoc(doc(db, 'watchUploads', videoId), {
        viewCount: increment(1)
      });
      
      setViewedVideos(prev => new Set([...prev, videoId]));
      setVideos(prev => prev.map(v => 
        v.id === videoId ? { ...v, viewCount: (v.viewCount || 0) + 1 } : v
      ));
    } catch (error) {
      console.error('Error updating view count:', error);
    }
  }

  async function handleDelete(videoId, videoURL, affDocURL, negDocURL) {
    if (!confirm('Delete this video and documents? This cannot be undone.')) return;
    try {
      await deleteDoc(doc(db, 'watchUploads', videoId));
      
      const videoMatch = /\/o\/(.+)\?/.exec(videoURL);
      if (videoMatch?.[1]) {
        const videoPath = decodeURIComponent(videoMatch[1]);
        await deleteObject(storageRef(storage, videoPath));
      }

      if (affDocURL) {
        const affMatch = /\/o\/(.+)\?/.exec(affDocURL);
        if (affMatch?.[1]) {
          const affPath = decodeURIComponent(affMatch[1]);
          await deleteObject(storageRef(storage, affPath));
        }
      }

      if (negDocURL) {
        const negMatch = /\/o\/(.+)\?/.exec(negDocURL);
        if (negMatch?.[1]) {
          const negPath = decodeURIComponent(negMatch[1]);
          await deleteObject(storageRef(storage, negPath));
        }
      }

      setVideos(v => v.filter(x => x.id !== videoId));
    } catch (err) {
      alert('Error deleting video: ' + err.message);
    }
  }

  function handleDownload(url, filename) {
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.target = '_blank';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  const filtered = videos.filter(
    v =>
      v.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      v.uploaderName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const featuredVideos = [...videos]
    .sort((a, b) => (b.viewCount || 0) - (a.viewCount || 0))
    .slice(0, 2);

  function formatViewCount(count) {
    if (count >= 1000000) return `${(count / 1000000).toFixed(1)}M views`;
    if (count >= 1000) return `${(count / 1000).toFixed(1)}K views`;
    return `${count || 0} ${count === 1 ? 'view' : 'views'}`;
  }

  function VideoCard({ video, isFeatured = false }) {
    return (
      <div
        className={`bg-white rounded-2xl shadow-lg overflow-hidden border ${
          isFeatured ? 'border-yellow-400 ring-2 ring-yellow-200' : 'border-gray-200'
        } hover:shadow-xl transition-shadow duration-300`}
      >
        <div className="px-6 py-4 bg-gray-50 border-b border-gray-200">
          <div className="flex justify-between items-start">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 bg-sky-600 rounded-full flex items-center justify-center text-white font-bold">
                  {video.uploaderName.charAt(0).toUpperCase()}
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900">{video.uploaderName}</h4>
                  <p className="text-sm text-gray-500">
                    {video.uploadedAt?.toDate
                      ? video.uploadedAt.toDate().toLocaleString()
                      : 'Unknown date'}
                  </p>
                </div>
              </div>
            </div>
            {video.uploaderId === currentUser.uid && (
              <button
                onClick={() =>
                  handleDelete(video.id, video.videoURL, video.affDocURL, video.negDocURL)
                }
                className="px-3 py-1 bg-red-100 text-red-600 rounded-lg hover:bg-red-200 transition-colors text-sm font-medium"
              >
                Delete
              </button>
            )}
          </div>
        </div>

        <div className="relative bg-black">
          {isFeatured && (
            <div className="absolute top-2 left-2 z-10 px-3 py-1 bg-yellow-500 text-white text-xs font-bold rounded-full flex items-center gap-1">
              <span>⭐</span> FEATURED
            </div>
          )}
          <video
            src={video.videoURL}
            controls
            controlsList="nodownload"
            className="w-full h-auto max-h-96 object-contain"
            poster={video.poster || undefined}
            onContextMenu={e => e.preventDefault()}
            onPlay={() => handleVideoPlay(video.id)}
          />
        </div>

        <div className="px-6 py-6">
          <div className="flex items-start justify-between mb-2">
            <h3 className="text-xl font-bold text-gray-900 leading-tight flex-1">
              {video.title}
            </h3>
            <div className="flex items-center gap-1 bg-gray-100 px-3 py-1 rounded-full">
              <span className="text-sm font-semibold text-gray-700">
                {formatViewCount(video.viewCount || 0)}
              </span>
            </div>
          </div>
          
          <div className="flex flex-wrap gap-3">
            {video.affDocURL && (
              <button
                onClick={() => handleDownload(video.affDocURL, video.affDocName || 'aff-document')}
                className="inline-flex items-center px-4 py-2 bg-green-100 text-green-800 rounded-xl hover:bg-green-200 transition-all duration-200 border border-green-200 font-medium"
              >
                <div className="w-4 h-4 mr-2 border-2 border-green-600 rounded"></div>
                Download Aff Doc
              </button>
            )}
            
            {video.negDocURL && (
              <button
                onClick={() => handleDownload(video.negDocURL, video.negDocName || 'neg-document')}
                className="inline-flex items-center px-4 py-2 bg-red-100 text-red-800 rounded-xl hover:bg-red-200 transition-all duration-200 border border-red-200 font-medium"
              >
                <div className="w-4 h-4 mr-2 border-2 border-red-600 rounded"></div>
                Download Neg Doc
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-sky-100 flex items-center justify-center">
        <div className="bg-white rounded-2xl shadow-xl p-12 text-center max-w-md">
          <div className="w-16 h-16 bg-sky-600 rounded-full mx-auto mb-6 flex items-center justify-center">
            <div className="w-8 h-8 border-2 border-white rounded-full"></div>
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Authentication Required</h2>
          <p className="text-gray-600 mb-6">
            Log in to access the Watch channel and view debate recordings.
          </p>
        </div>
      </div>
    );
  }

  if (!hasUploaded) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-sky-100">
        <div className="max-w-2xl mx-auto px-6 py-16">
          <div className="bg-white rounded-2xl shadow-xl p-8 text-center mb-8">
            <div className="w-20 h-20 bg-sky-600 rounded-full mx-auto mb-6 flex items-center justify-center">
              <div className="w-0 h-0 border-l-[16px] border-l-white border-y-[12px] border-y-transparent"></div>
            </div>
            <h2 className="text-3xl font-bold text-gray-900 mb-4">Welcome to Watch</h2>
            <p className="text-gray-600 mb-8 text-lg">
              You must upload a round recording before accessing the Watch channel. 
              Share your debates with the community and unlock access to all content.
            </p>
          </div>
          <WatchUploadForm onUploaded={() => setHasUploaded(true)} />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-sky-100">
      <div className="max-w-4xl mx-auto px-6 py-8">
        <div className="bg-white rounded-2xl shadow-lg p-8 mb-8 border border-gray-200">
          <h1 className="text-4xl font-bold mb-4">
            <span className="text-sky-600">
              Watch
            </span>{" "}
            <span className="text-gray-900">Channel</span>
          </h1>
          <p className="text-gray-600 text-lg mb-6">
            Explore debate recordings shared by the community
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1 relative">
              <input
                type="text"
                placeholder="Search videos by title or uploader..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="w-full border border-gray-300 rounded-xl px-4 py-3 pr-12 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition-colors"
              />
              <div className="absolute right-4 top-1/2 transform -translate-y-1/2">
                <div className="w-5 h-5 border-2 border-gray-400 rounded-full"></div>
              </div>
            </div>
            <button
              onClick={() => setShowUploadForm(v => !v)}
              className={`px-6 py-3 rounded-xl font-semibold transition-all duration-200 shadow-md hover:shadow-lg ${
                showUploadForm
                  ? 'bg-gray-500 hover:bg-gray-600 text-white'
                  : 'bg-sky-600 hover:bg-sky-700 text-white'
              }`}
            >
              {showUploadForm ? 'Cancel Upload' : 'Upload New Video'}
            </button>
          </div>
        </div>

        {showUploadForm && (
          <div className="mb-8">
            <WatchUploadForm onUploaded={() => setShowUploadForm(false)} />
          </div>
        )}

        {featuredVideos.length > 0 && !searchTerm && (
          <div className="mb-8">
            <div className="bg-gradient-to-r from-yellow-50 to-orange-50 rounded-2xl shadow-lg p-6 border border-yellow-200">
              <h2 className="text-2xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                <span className="text-2xl">🏆</span>
                Featured Videos
                <span className="text-sm font-normal text-gray-600 ml-2">Most Viewed</span>
              </h2>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {featuredVideos.map(video => (
                  <VideoCard key={video.id} video={video} isFeatured={true} />
                ))}
              </div>
            </div>
          </div>
        )}

        {filtered.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-lg p-16 text-center border border-gray-200">
            <div className="w-20 h-20 bg-gray-100 rounded-full mx-auto mb-6 flex items-center justify-center">
              <div className="w-0 h-0 border-l-[16px] border-l-gray-400 border-y-[12px] border-y-transparent"></div>
            </div>
            <h3 className="text-xl font-semibold text-gray-700 mb-2">No videos found</h3>
            <p className="text-gray-500">
              {searchTerm ? 'Try adjusting your search terms' : 'No videos have been uploaded yet'}
            </p>
          </div>
        ) : (
          <div>
            {!searchTerm && featuredVideos.length > 0 && (
              <h2 className="text-xl font-bold text-gray-900 mb-4">All Videos</h2>
            )}
            <div className="space-y-8">
              {filtered.map(video => (
                <VideoCard key={video.id} video={video} isFeatured={false} />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}