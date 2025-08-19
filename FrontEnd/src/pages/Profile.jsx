// Profile.jsx - User profile page displaying personal information, activity history, and content management
import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { db, auth } from '../firebase';
import { 
  doc, 
  getDoc, 
  deleteDoc, 
  collection, 
  query, 
  where, 
  orderBy, 
  limit, 
  getDocs,
  onSnapshot
} from 'firebase/firestore';
import { ref, deleteObject } from 'firebase/storage';
import { storage } from '../firebase';

export default function Profile() {
  const { uid } = useParams();
  const navigate = useNavigate();
  const [currentUser, setCurrentUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [videos, setVideos] = useState([]);
  const [participations, setParticipations] = useState([]);
  const [isOwnProfile, setIsOwnProfile] = useState(false);

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(user => {
      setCurrentUser(user);
      if (user) {
        const profileUid = uid || user.uid;
        setIsOwnProfile(profileUid === user.uid);
        fetchProfile(profileUid);
        fetchVideos(profileUid);
        fetchParticipations(profileUid);
      } else {
        setLoading(false);
      }
    });
    return () => unsubscribe();
  }, [uid]);

  const fetchProfile = async (userId) => {
    try {
      const userDoc = await getDoc(doc(db, 'users', userId));
      if (userDoc.exists()) {
        const userData = userDoc.data();
        setProfile(userData);
      } else if (isOwnProfile) {
        const fallbackProfile = {
          fullName: currentUser?.displayName || currentUser?.email?.split('@')[0] || 'Anonymous',
          email: currentUser?.email,
          graduationYear: null,
          wikiLink: '',
          tabroomLink: '',
          bio: '',
          createdAt: new Date()
        };
        await setDoc(doc(db, 'users', userId), fallbackProfile);
        setProfile(fallbackProfile);
      } else {
        setError('Profile not found');
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
      setError('Failed to load profile');
    } finally {
      setLoading(false);
    }
  };

  const fetchVideos = async (userId) => {
    try {
      const videosQuery = query(
        collection(db, 'videos'),
        where('uploaderId', '==', userId),
        orderBy('uploadDate', 'desc')
      );
      
      const unsubscribe = onSnapshot(videosQuery, (snapshot) => {
        const videosData = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
        setVideos(videosData);
      });

      return unsubscribe;
    } catch (error) {
      console.error('Error fetching videos:', error);
    }
  };

  const fetchParticipations = async (userId) => {
    try {
      const participationsQuery = query(
        collection(db, 'rounds'),
        where('participants', 'array-contains', userId),
        orderBy('dateTime', 'desc'),
        limit(10)
      );

      const snapshot = await getDocs(participationsQuery);
      const participationsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));

      const enrichedParticipations = await Promise.all(
        participationsData.map(async (participation) => {
          if (participation.creatorId) {
            const creatorDoc = await getDoc(doc(db, 'users', participation.creatorId));
            if (creatorDoc.exists()) {
              participation.creatorName = creatorDoc.data().fullName || 'Unknown';
            }
          }
          return participation;
        })
      );

      setParticipations(enrichedParticipations);
    } catch (error) {
      console.error('Error fetching participations:', error);
    }
  };

  const isRoundActive = (round) => {
    if (!round.dateTime) return false;
    const roundTime = round.dateTime.toDate ? round.dateTime.toDate() : new Date(round.dateTime);
    const now = new Date();
    const timeDiff = roundTime.getTime() - now.getTime();
    return timeDiff > -60 * 60 * 1000;
  };

  const handleDeleteVideo = async (videoId, videoData) => {
    if (!window.confirm('Are you sure you want to delete this video? This action cannot be undone.')) {
      return;
    }

    try {
      if (videoData.videoUrl) {
        const videoRef = ref(storage, videoData.videoUrl);
        await deleteObject(videoRef);
      }

      if (videoData.affDocumentUrl) {
        const affRef = ref(storage, videoData.affDocumentUrl);
        await deleteObject(affRef);
      }

      if (videoData.negDocumentUrl) {
        const negRef = ref(storage, videoData.negDocumentUrl);
        await deleteObject(negRef);
      }

      await deleteDoc(doc(db, 'videos', videoId));
      setMessage('Video deleted successfully!');
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      console.error('Error deleting video:', error);
      setError('Failed to delete video. Please try again.');
    }
  };

  const handleDeleteRound = async (roundId) => {
    if (!window.confirm('Are you sure you want to delete this round? This action cannot be undone.')) {
      return;
    }

    try {
      await deleteDoc(doc(db, 'rounds', roundId));
      
      const joinRequestsQuery = query(
        collection(db, 'rounds'),
        where('id', '==', roundId)
      );
      const joinRequestsSnapshot = await getDocs(joinRequestsQuery);
      joinRequestsSnapshot.forEach(async (doc) => {
        await deleteDoc(doc.ref);
      });

      setMessage('Round deleted successfully!');
      setTimeout(() => setMessage(''), 3000);
      
      fetchParticipations(uid || currentUser?.uid);
    } catch (error) {
      console.error('Error deleting round:', error);
      setError('Failed to delete round. Please try again.');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="bg-white rounded-2xl shadow-xl p-12 text-center">
          <div className="w-16 h-16 bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full mx-auto mb-6 animate-pulse"></div>
          <p className="text-gray-600">Loading profile...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="bg-white rounded-2xl shadow-xl p-12 text-center max-w-md">
          <div className="w-16 h-16 bg-gradient-to-r from-red-500 to-pink-500 rounded-full mx-auto mb-6 flex items-center justify-center">
            <div className="w-8 h-8 text-white font-bold text-xl">❌</div>
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Error Loading Profile</h2>
          <p className="text-gray-600 mb-6">{error}</p>
          <button
            onClick={() => navigate('/')}
            className="inline-flex items-center px-6 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl hover:from-indigo-700 hover:to-purple-700 transition-all duration-200 shadow-lg hover:shadow-xl font-semibold"
          >
            Go Home
          </button>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="bg-white rounded-2xl shadow-xl p-12 text-center max-w-md">
          <div className="w-16 h-16 bg-gradient-to-r from-red-500 to-pink-500 rounded-full mx-auto mb-6 flex items-center justify-center">
            <div className="w-8 h-8 text-white font-bold text-xl">❌</div>
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Profile Not Found</h2>
          <p className="text-gray-600 mb-6">This user profile doesn't exist.</p>
          <button
            onClick={() => navigate('/')}
            className="inline-flex items-center px-6 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl hover:from-indigo-700 hover:to-purple-700 transition-all duration-200 shadow-lg hover:shadow-xl font-semibold"
          >
            Go Home
          </button>
        </div>
      </div>
    );
  }

  const formatNameWithYear = (name, graduationYear) => {
    if (!graduationYear) return name;
    return `${name} '${graduationYear.toString().slice(-2)}`;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
      <div className="max-w-7xl mx-auto px-6 py-16">
        {message && (
          <div className="bg-white rounded-2xl shadow-lg p-6 mb-8 border border-gray-200">
            <p className="text-gray-800">{message}</p>
          </div>
        )}

        <div className="bg-white rounded-2xl shadow-xl p-8 border border-gray-200 mb-8">
          <div className="flex items-start justify-between mb-6">
            <div className="flex-1">
              <h1 className="text-4xl font-bold text-gray-900 mb-4">
                {formatNameWithYear(profile.fullName, profile.graduationYear)}
              </h1>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">Contact Information</h3>
                  <div className="space-y-2">
                    <p className="text-gray-600">
                      <span className="font-medium">Email:</span> {profile.email}
                    </p>
                    {profile.graduationYear && (
                      <p className="text-gray-600">
                        <span className="font-medium">Graduation Year:</span> {profile.graduationYear}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">Debate Links</h3>
                  <div className="space-y-2">
                    {profile.wikiLink && (
                      <a
                        href={profile.wikiLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block text-indigo-600 hover:text-indigo-800 transition-colors"
                      >
                        Wiki Profile
                      </a>
                    )}
                    {profile.tabroomLink && (
                      <a
                        href={profile.tabroomLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block text-indigo-600 hover:text-indigo-800 transition-colors"
                      >
                        Tabroom Profile
                      </a>
                    )}
                    {!profile.wikiLink && !profile.tabroomLink && (
                      <p className="text-gray-500 text-sm">No debate links added yet</p>
                    )}
                  </div>
                </div>
              </div>

              {profile.bio && (
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">Bio</h3>
                  <p className="text-gray-700 leading-relaxed">{profile.bio}</p>
                </div>
              )}
            </div>

            {isOwnProfile && (
              <div className="flex gap-2">
                <Link
                  to="/edit-profile"
                  className="inline-flex items-center px-6 py-3 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-all duration-200 shadow-lg hover:shadow-xl font-semibold"
                >
                  Edit Profile
                </Link>
                <Link
                  to="/watch/upload"
                  className="inline-flex items-center px-6 py-3 bg-green-600 text-white rounded-xl hover:bg-green-700 transition-all duration-200 shadow-lg hover:shadow-xl font-semibold"
                >
                  Upload Video
                </Link>
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="bg-white rounded-2xl shadow-xl p-8 border border-gray-200">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Uploaded Videos</h2>
            {videos.length === 0 ? (
              <div className="text-center py-12">
                <div className="w-16 h-16 bg-gradient-to-r from-gray-100 to-gray-200 rounded-full mx-auto mb-4 flex items-center justify-center">
                  <div className="w-8 h-8 text-gray-400 font-bold text-lg">📹</div>
                </div>
                <h3 className="text-lg font-semibold text-gray-700 mb-2">No videos uploaded</h3>
                <p className="text-gray-500">
                  {isOwnProfile ? "You haven't uploaded any videos yet." : "This user hasn't uploaded any videos yet."}
                </p>
                {isOwnProfile && (
                  <Link
                    to="/watch/upload"
                    className="inline-flex items-center px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors mt-4 text-sm font-medium"
                  >
                    Upload Your First Video
                  </Link>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                {videos.map((video) => (
                  <div key={video.id} className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                    <div className="flex items-start justify-between mb-2">
                      <h3 className="font-semibold text-gray-900">{video.title}</h3>
                      {isOwnProfile && (
                        <button
                          onClick={() => handleDeleteVideo(video.id, video)}
                          className="px-3 py-1 bg-red-600 text-white rounded text-xs hover:bg-red-700 transition-colors"
                        >
                          Delete
                        </button>
                      )}
                    </div>
                    <p className="text-sm text-gray-600 mb-2">{video.description}</p>
                    <div className="flex items-center gap-4 text-xs text-gray-500">
                      <span>👁 {video.viewCount || 0} views</span>
                      <span>📅 {video.uploadDate?.toDate?.()?.toLocaleDateString() || 'Unknown'}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl shadow-xl p-8 border border-gray-200">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Recent Participations</h2>
            {participations.length === 0 ? (
              <div className="text-center py-12">
                <div className="w-16 h-16 bg-gradient-to-r from-gray-100 to-gray-200 rounded-full mx-auto mb-4 flex items-center justify-center">
                  <div className="w-8 h-8 text-gray-400 font-bold text-lg">🎯</div>
                </div>
                <h3 className="text-lg font-semibold text-gray-700 mb-2">No participations yet</h3>
                <p className="text-gray-500">
                  {isOwnProfile ? "You haven't participated in any rounds yet." : "This user hasn't participated in any rounds yet."}
                </p>
                {isOwnProfile && (
                  <Link
                    to="/practice"
                    className="inline-flex items-center px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors mt-4 text-sm font-medium"
                  >
                    Find Rounds to Join
                  </Link>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                {participations.map((participation) => (
                  <div key={participation.id} className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex-1">
                        <h3 className="font-semibold text-gray-900">{participation.name}</h3>
                        <p className="text-sm text-gray-600">{participation.eventType}</p>
                      </div>
                      {isOwnProfile && participation.creatorId === currentUser?.uid && (
                        <button
                          onClick={() => handleDeleteRound(participation.id)}
                          className="px-3 py-1 bg-red-600 text-white rounded text-xs hover:bg-red-700 transition-colors ml-2"
                        >
                          Delete
                        </button>
                      )}
                    </div>
                    <div className="flex items-center gap-4 text-xs text-gray-500">
                      <span>👤 {participation.creatorName || 'Unknown'}</span>
                      <span>📅 {participation.dateTime?.toDate?.()?.toLocaleDateString() || 'Unknown'}</span>
                      <span className={`px-2 py-1 rounded text-xs font-medium ${
                        isRoundActive(participation) 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-gray-100 text-gray-800'
                      }`}>
                        {isRoundActive(participation) ? 'Active' : 'Completed'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}