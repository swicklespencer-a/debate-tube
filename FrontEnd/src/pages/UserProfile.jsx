// Public profile page for viewing other users' information and activity
import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { auth, db } from '../firebase';
import { 
  doc, 
  getDoc, 
  collection, 
  query, 
  where, 
  getDocs, 
  orderBy, 
  limit 
} from 'firebase/firestore';

export default function UserProfile() {
  const { uid } = useParams();
  const [currentUser, setCurrentUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [userVideos, setUserVideos] = useState([]);
  const [videosLoading, setVideosLoading] = useState(true);
  const [activeRounds, setActiveRounds] = useState([]);
  const [roundsLoading, setRoundsLoading] = useState(true);
  const [practiceParticipation, setPracticeParticipation] = useState([]);
  const [participationLoading, setParticipationLoading] = useState(true);

  const formatNameWithYear = (name, graduationYear) => {
    if (!graduationYear) return name;
    return `${name} '${graduationYear.toString().slice(-2)}`;
  };

  const getInitials = (name) => {
    if (!name) return '?';
    return name.split(' ').map(n => n.charAt(0)).join('').toUpperCase().slice(0, 2);
  };

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(user => {
      setCurrentUser(user);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!uid) return;
    
    const fetchProfile = async () => {
      setLoading(true);
      try {
        const ref = doc(db, 'users', uid);
        const snap = await getDoc(ref);
        
        if (snap.exists()) {
          setProfile(snap.data());
        } else {
          setProfile(null);
        }
      } catch (error) {
        console.error('Error fetching profile:', error);
        setProfile(null);
      } finally {
        setLoading(false);
      }
    };
    
    fetchProfile();
  }, [uid]);

  useEffect(() => {
    if (!uid) return;
    
    const fetchUserVideos = async () => {
      setVideosLoading(true);
      try {
        const q = query(
          collection(db, 'watchUploads'),
          where('uploaderId', '==', uid)
        );
        const snap = await getDocs(q);
        const videos = snap.docs
          .map(d => ({ id: d.id, ...d.data() }))
          .sort((a, b) => (b.uploadedAt?.seconds || 0) - (a.uploadedAt?.seconds || 0));
        setUserVideos(videos);
      } catch (error) {
        console.error('Error fetching user videos:', error);
        setUserVideos([]);
      } finally {
        setVideosLoading(false);
      }
    };
    fetchUserVideos();
  }, [uid]);

  useEffect(() => {
    if (!uid) return;
    
    const fetchActiveRounds = async () => {
      setRoundsLoading(true);
      try {
        const q = query(
          collection(db, 'rounds'),
          where('creatorId', '==', uid),
          orderBy('dateTime', 'desc')
        );
        const snap = await getDocs(q);
        const rounds = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        
        const now = new Date();
        const activeRounds = rounds.filter(round => {
          const roundDate = round.dateTime?.toDate?.() ?? new Date(round.dateTime);
          const timeDiff = roundDate.getTime() - now.getTime();
          return timeDiff > -60 * 60 * 1000;
        });
        
        setActiveRounds(activeRounds);
      } catch (error) {
        console.error('Error fetching active rounds:', error);
        setActiveRounds([]);
      } finally {
        setRoundsLoading(false);
      }
    };
    fetchActiveRounds();
  }, [uid]);

  useEffect(() => {
    if (!uid) return;
    
    const fetchPracticeParticipation = async () => {
      setParticipationLoading(true);
      try {
        const q = query(
          collection(db, 'users', uid, 'practiceParticipation'),
          orderBy('joinedAt', 'desc'),
          limit(10)
        );
        const snap = await getDocs(q);
        const participation = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        
        const creatorIds = [...new Set(participation.map(p => p.creatorId))];
        const creatorNames = {};
        
        for (const creatorId of creatorIds) {
          try {
            const creatorDoc = await getDoc(doc(db, 'users', creatorId));
            if (creatorDoc.exists()) {
              creatorNames[creatorId] = creatorDoc.data().fullName || 'Unknown';
            }
          } catch (error) {
            console.error('Error fetching creator name:', error);
            creatorNames[creatorId] = 'Unknown';
          }
        }
        
        const enrichedParticipation = participation.map(p => ({
          ...p,
          creatorName: creatorNames[p.creatorId] || 'Unknown'
        }));
        
        setPracticeParticipation(enrichedParticipation);
      } catch (error) {
        console.error('Error fetching practice participation:', error);
        setPracticeParticipation([]);
      } finally {
        setParticipationLoading(false);
      }
    };
    fetchPracticeParticipation();
  }, [uid]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-sky-100 flex items-center justify-center">
        <div className="bg-white rounded-2xl shadow-xl p-12 text-center">
          <div className="w-16 h-16 bg-gradient-to-r from-sky-500 to-blue-500 rounded-full mx-auto mb-6 animate-pulse"></div>
          <p className="text-gray-600">Loading profile...</p>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-sky-100 flex items-center justify-center">
        <div className="bg-white rounded-2xl shadow-xl p-12 text-center max-w-md">
          <div className="w-16 h-16 bg-gradient-to-r from-red-500 to-pink-500 rounded-full mx-auto mb-6 flex items-center justify-center">
            <div className="w-8 h-8 text-white font-bold text-xl">❌</div>
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Profile Not Found</h2>
          <p className="text-gray-600 mb-6">This user profile doesn't exist or has been removed.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-sky-100">
      <div className="max-w-4xl mx-auto px-6 py-16">
        <div className="bg-white rounded-2xl shadow-xl overflow-hidden border border-gray-200 mb-8">
          <div className="h-32 bg-gradient-to-r from-sky-500 via-blue-500 to-slate-500 relative">
            <div className="absolute inset-0 bg-black bg-opacity-20"></div>
          </div>
          <div className="relative px-8 pb-8">
            <div className="absolute -top-16 left-8">
              <div className="w-32 h-32 bg-gradient-to-r from-sky-600 to-blue-600 rounded-full border-4 border-white shadow-xl flex items-center justify-center">
                <span className="text-white font-bold text-4xl">
                  {getInitials(profile.fullName)}
                </span>
              </div>
            </div>
            <div className="pt-20">
              <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between">
                <div className="flex-1">
                  <h1 className="text-3xl font-bold text-gray-900 mb-2">
                    {formatNameWithYear(profile.fullName, profile.graduationYear)}
                  </h1>
                  
                  {profile.email && (
                    <p className="text-gray-600 mb-4">{profile.email}</p>
                  )}
                  
                  {!roundsLoading && activeRounds.length > 0 && (
                    <div className="inline-flex items-center px-4 py-2 bg-gradient-to-r from-blue-100 to-sky-100 text-blue-800 rounded-full border border-blue-200 mb-4">
                      <div className="w-2 h-2 bg-blue-500 rounded-full mr-2"></div>
                      Hosting {activeRounds.length} active debate{activeRounds.length !== 1 ? 's' : ''}
                    </div>
                  )}
                  
                  {!participationLoading && practiceParticipation.length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-4">
                      <span className="text-sm text-gray-500">Practice rounds joined:</span>
                      <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm font-medium">
                        {practiceParticipation.length}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {!participationLoading && practiceParticipation.length > 0 && (
          <div className="bg-white rounded-2xl shadow-lg p-8 border border-gray-200 mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Recent Practice Participation</h2>
            <div className="space-y-4">
              {practiceParticipation.slice(0, 5).map((participation) => (
                <div key={participation.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
                  <div>
                    <p className="font-medium text-gray-900">{participation.roundName}</p>
                    <p className="text-sm text-gray-600">Hosted by {participation.creatorName}</p>
                  </div>
                  <span className="text-sm text-gray-500">
                    {participation.joinedAt?.toDate?.()?.toLocaleDateString() || 'Unknown date'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="bg-white rounded-2xl shadow-lg p-8 border border-gray-200">
            <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center">
              <div className="w-6 h-6 bg-gradient-to-r from-sky-500 to-blue-500 rounded-lg mr-3"></div>
              Basic Information
            </h2>
            <div className="space-y-4">
              <div>
                <span className="text-sm font-medium text-gray-500">Full Name</span>
                <p className="text-gray-900">{profile.fullName || 'Not provided'}</p>
              </div>
              <div>
                <span className="text-sm font-medium text-gray-500">Email</span>
                <p className="text-gray-900">{profile.email || 'Not provided'}</p>
              </div>
              <div>
                <span className="text-sm font-medium text-gray-500">Graduation Year</span>
                <p className="text-gray-900">{profile.graduationYear ? `'${profile.graduationYear.toString().slice(-2)}` : 'Not provided'}</p>
              </div>
            </div>
          </div>

          {!roundsLoading && activeRounds.length > 0 ? (
            <div className="bg-white rounded-2xl shadow-lg p-8 border border-gray-200">
              <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center">
                <div className="w-6 h-6 bg-gradient-to-r from-green-500 to-emerald-500 rounded-lg mr-3"></div>
                Active Debate Rounds
              </h2>
              <div className="space-y-4">
                {activeRounds.map((round) => (
                  <div key={round.id} className="p-4 bg-gray-50 rounded-xl">
                    <h3 className="font-medium text-gray-900 mb-2">{round.name}</h3>
                    <p className="text-sm text-gray-600">
                      {round.dateTime?.toDate?.()?.toLocaleString() || 'Date not set'}
                    </p>
                    <p className="text-sm text-gray-500">
                      {round.participants?.length || 0} participants
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-2xl shadow-lg p-8 border border-gray-200">
              <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center">
                <div className="w-6 h-6 bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg mr-3"></div>
                External Links
              </h2>
              <div className="space-y-4">
                {profile.wikiLink ? (
                  <a
                    href={profile.wikiLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center px-4 py-2 bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition-colors"
                  >
                    <span className="mr-2">📚</span>
                    Wiki Profile
                  </a>
                ) : (
                  <p className="text-gray-500 text-sm">No wiki link provided</p>
                )}
                
                {profile.tabroomLink ? (
                  <a
                    href={profile.tabroomLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center px-4 py-2 bg-green-100 text-green-700 rounded-lg hover:bg-green-200 transition-colors"
                  >
                    <span className="mr-2">🏆</span>
                    Tabroom Profile
                  </a>
                ) : (
                  <p className="text-gray-500 text-sm">No tabroom link provided</p>
                )}
              </div>
            </div>
          )}
        </div>

        {!roundsLoading && activeRounds.length > 0 && (profile.wikiLink || profile.tabroomLink) && (
          <div className="bg-white rounded-2xl shadow-lg p-8 border border-gray-200 mt-8">
            <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center">
              <div className="w-6 h-6 bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg mr-3"></div>
              External Links
            </h2>
            <div className="flex flex-wrap gap-4">
              {profile.wikiLink && (
                <a
                  href={profile.wikiLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center px-4 py-2 bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition-colors"
                >
                  <span className="mr-2">📚</span>
                  Wiki Profile
                </a>
              )}
              
              {profile.tabroomLink && (
                <a
                  href={profile.tabroomLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center px-4 py-2 bg-green-100 text-green-700 rounded-lg hover:bg-green-200 transition-colors"
                >
                  <span className="mr-2">🏆</span>
                  Tabroom Profile
                </a>
              )}
            </div>
          </div>
        )}

        <div className="bg-white rounded-2xl shadow-lg p-8 border border-gray-200 mt-8">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-gray-900">Debate Videos</h2>
            {!videosLoading && userVideos.length > 0 && (
              <span className="text-sm text-gray-500">{userVideos.length} video{userVideos.length !== 1 ? 's' : ''}</span>
            )}
          </div>
          
          {videosLoading ? (
            <div className="text-center py-8">
              <div className="w-8 h-8 border-2 border-gray-300 border-t-blue-500 rounded-full animate-spin mx-auto mb-4"></div>
              <p className="text-gray-500">Loading videos...</p>
            </div>
          ) : userVideos.length === 0 ? (
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-gradient-to-r from-gray-100 to-gray-200 rounded-full mx-auto mb-4 flex items-center justify-center">
                <div className="w-0 h-0 border-l-[12px] border-l-gray-400 border-y-[8px] border-y-transparent"></div>
              </div>
              <h3 className="text-lg font-semibold text-gray-700 mb-2">No videos uploaded yet</h3>
              <p className="text-gray-500">This user hasn't uploaded any debate videos yet.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {userVideos.map((video) => (
                <div key={video.id} className="bg-gray-50 rounded-xl p-4">
                  <h3 className="font-medium text-gray-900 mb-2 line-clamp-2">{video.title}</h3>
                  <p className="text-sm text-gray-500 mb-3">
                    Uploaded {video.uploadedAt?.toDate?.()?.toLocaleDateString() || 'Unknown date'}
                  </p>
                  <div className="flex items-center gap-2 text-xs text-gray-500">
                    <span>📄 {video.affDocName}</span>
                    <span>📄 {video.negDocName}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="mt-8">
          <Link
            to="/practice"
            className="inline-flex items-center px-6 py-3 bg-gradient-to-r from-sky-600 to-blue-600 text-white rounded-xl hover:from-sky-700 hover:to-blue-700 transition-all duration-200 shadow-lg hover:shadow-xl font-semibold"
          >
            <span className="mr-2">←</span>
            Back to Practice
          </Link>
        </div>
      </div>
    </div>
  );
}