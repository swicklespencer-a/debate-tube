// RoundDetail.jsx - Detailed view of a specific debate round with participant management
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { db, auth } from '../firebase';
import { 
  doc, 
  getDoc, 
  updateDoc, 
  arrayUnion, 
  arrayRemove,
  onSnapshot,
  deleteDoc,
  collection,
  query,
  where,
  getDocs
} from 'firebase/firestore';

export default function RoundDetail() {
  const { roundId } = useParams();
  const navigate = useNavigate();
  
  const [round, setRound] = useState(null);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [participantNames, setParticipantNames] = useState({});
  const [spectatorNames, setSpectatorNames] = useState({});
  const [creatorData, setCreatorData] = useState(null);

  const formatNameWithYear = (name, graduationYear) => {
    if (!graduationYear) return name;
    return `${name} '${graduationYear.toString().slice(-2)}`;
  };

  const getEventTypeColor = (eventType) => {
    const colors = {
      'Lincoln-Douglas': 'from-blue-500 to-indigo-500',
      'Policy': 'from-green-500 to-emerald-500',
      'Public Forum': 'from-purple-500 to-pink-500',
      'Congressional': 'from-yellow-500 to-orange-500',
      'World Schools': 'from-red-500 to-pink-500'
    };
    return colors[eventType] || 'from-gray-500 to-gray-600';
  };

  const isRoundActive = () => {
    if (!round?.dateTime) return false;
    const roundTime = round.dateTime.toDate ? round.dateTime.toDate() : new Date(round.dateTime);
    const now = new Date();
    return roundTime > now;
  };

  const handleLeaveRound = async () => {
    if (!user || !round) return;

    try {
      const roundRef = doc(db, 'rounds', roundId);
      await updateDoc(roundRef, {
        participants: arrayRemove(user.uid),
        spectators: arrayRemove(user.uid)
      });
      setMessage('Successfully left the round!');
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      console.error('Error leaving round:', error);
      setMessage('Failed to leave round. Please try again.');
    }
  };

  const removeUserFromRound = async (userId, role) => {
    if (!round || round.creatorId !== user?.uid) return;

    try {
      const roundRef = doc(db, 'rounds', roundId);
      if (role === 'participant') {
        await updateDoc(roundRef, {
          participants: arrayRemove(userId)
        });
      } else if (role === 'spectator') {
        await updateDoc(roundRef, {
          spectators: arrayRemove(userId)
        });
      }
      setMessage('User removed successfully!');
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      console.error('Error removing user:', error);
      setMessage('Failed to remove user. Please try again.');
    }
  };

  const handleDeleteRound = async () => {
    if (!round || round.creatorId !== user?.uid) return;

    if (!window.confirm('Are you sure you want to delete this round? This action cannot be undone.')) {
      return;
    }

    try {
      const roundRef = doc(db, 'rounds', roundId);
      await deleteDoc(roundRef);
      navigate('/practice');
    } catch (error) {
      console.error('Error deleting round:', error);
      setMessage('Failed to delete round. Please try again.');
    }
  };

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(user => {
      setUser(user);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!roundId) return;

    const roundRef = doc(db, 'rounds', roundId);
    const unsubscribe = onSnapshot(roundRef, async (doc) => {
      if (doc.exists()) {
        const roundData = doc.data();
        setRound({ id: doc.id, ...roundData });
        
        if (roundData.creatorId) {
          const creatorDoc = await getDoc(doc(db, 'users', roundData.creatorId));
          if (creatorDoc.exists()) {
            setCreatorData(creatorDoc.data());
          }
        }
        
        setLoading(false);
      } else {
        setRound(null);
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, [roundId]);

  useEffect(() => {
    if (!round) return;

    const fetchUserNames = async (userIds, setNameFunction) => {
      if (!userIds || userIds.length === 0) return;

      const names = {};
      for (const userId of userIds) {
        try {
          const userDoc = await getDoc(doc(db, 'users', userId));
          if (userDoc.exists()) {
            const userData = userDoc.data();
            names[userId] = formatNameWithYear(userData.fullName || 'Anonymous', userData.graduationYear);
          } else {
            names[userId] = 'Unknown User';
          }
        } catch (error) {
          console.error('Error fetching user name:', error);
          names[userId] = 'Error Loading User';
        }
      }
      setNameFunction(names);
    };

    fetchUserNames(round.participants, setParticipantNames);
    fetchUserNames(round.spectators, setSpectatorNames);
  }, [round]);

  const canSeeZoomLink = () => {
    if (!round || !user) return false;
    return round.creatorId === user.uid || 
           round.participants.includes(user.uid) || 
           round.spectators.includes(user.uid);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="bg-white rounded-2xl shadow-xl p-12 text-center">
          <div className="w-16 h-16 bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full mx-auto mb-6 animate-pulse"></div>
          <p className="text-gray-600">Loading round details...</p>
        </div>
      </div>
    );
  }

  if (!round) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="bg-white rounded-2xl shadow-xl p-12 text-center max-w-md">
          <div className="w-16 h-16 bg-gradient-to-r from-red-500 to-pink-500 rounded-full mx-auto mb-6 flex items-center justify-center">
            <div className="w-8 h-8 text-white font-bold text-xl">❌</div>
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Round Not Found</h2>
          <p className="text-gray-600 mb-6">This round doesn't exist or has been deleted.</p>
          <Link
            to="/practice"
            className="inline-flex items-center px-6 py-3 bg-indigo-600 to-purple-600 text-white rounded-xl hover:from-indigo-700 hover:to-purple-700 transition-all duration-200 shadow-lg hover:shadow-xl font-semibold"
          >
            Back to Practice
          </Link>
        </div>
      </div>
    );
  }

  const isUserParticipant = user && round.participants.includes(user.uid);
  const isUserSpectator = user && round.spectators.includes(user.uid);
  const isUserInRound = isUserParticipant || isUserSpectator;
  const isUserCreator = user && round.creatorId === user.uid;
  const isRoundFull = round.participants.length >= round.maxCompetitors;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
      <div className="max-w-6xl mx-auto px-6 py-16">
        <div className="bg-white rounded-2xl shadow-xl p-8 border border-gray-200 mb-8">
          <div className="flex items-start justify-between mb-6">
            <div className="flex-1">
              <div className="flex items-center gap-4 mb-4">
                <Link
                  to="/practice"
                  className="inline-flex items-center px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
                >
                  ← Back to Practice
                </Link>
                <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-gradient-to-r ${getEventTypeColor(round.eventType)} text-white`}>
                  {round.eventType}
                </span>
              </div>
              
              <h1 className="text-4xl font-bold text-gray-900 mb-4">{round.name}</h1>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
                <div className="text-center">
                  <div className="text-2xl font-bold text-indigo-600">{round.participants.length}</div>
                  <div className="text-sm text-gray-600">Participants</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-purple-600">{round.spectators.length}</div>
                  <div className="text-sm text-gray-600">Spectators</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-gray-600">{round.maxCompetitors}</div>
                  <div className="text-sm text-gray-600">Max Competitors</div>
                </div>
              </div>

              <div className="mb-6">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-gray-700">Participant Progress</span>
                  <span className="text-sm text-gray-500">
                    {round.participants.length}/{round.maxCompetitors}
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div 
                    className={`h-2 rounded-full transition-all duration-300 ${
                      isRoundFull ? 'bg-red-500' : 'bg-green-500'
                    }`}
                    style={{ width: `${(round.participants.length / round.maxCompetitors) * 100}%` }}
                  ></div>
                </div>
                {isRoundFull && (
                  <p className="text-sm text-red-600 mt-1 font-medium">ROUND FULL!</p>
                )}
              </div>

              <div className="flex items-center gap-4 text-sm text-gray-500">
                <span>📅 {round.dateTime?.toDate?.()?.toLocaleString() || 'Date not set'}</span>
                <span>👤 Created by {creatorData?.fullName || 'Unknown'}</span>
                <span>🌍 {round.isPublic ? 'Public' : 'Private'}</span>
              </div>
            </div>

            {isUserCreator && (
              <div className="flex gap-2">
                <button
                  onClick={handleDeleteRound}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm font-medium"
                >
                  Delete Round
                </button>
              </div>
            )}
          </div>
        </div>

        {message && (
          <div className="bg-white rounded-2xl shadow-lg p-6 mb-8 border border-gray-200">
            <p className="text-gray-800">{message}</p>
          </div>
        )}

        {round.zoomMeeting && (
          <div className="bg-white rounded-2xl shadow-xl p-8 border border-gray-200 mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Zoom Meeting</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Meeting Code</label>
                <input
                  type="text"
                  value={round.zoomMeeting.meetingCode}
                  readOnly
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg text-center font-mono"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Password</label>
                <input
                  type="text"
                  value={round.zoomMeeting.password}
                  readOnly
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg text-center font-mono"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Meeting ID</label>
                <input
                  type="text"
                  value={round.zoomMeeting.meetingId}
                  readOnly
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg text-center font-mono"
                />
              </div>
            </div>
            
            {canSeeZoomLink() && round.zoomMeeting.joinUrl && (
              <div className="text-center">
                <a
                  href={round.zoomMeeting.joinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center px-6 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-all duration-200 shadow-lg hover:shadow-xl font-semibold"
                >
                  🎥 Join Zoom Meeting
                </a>
              </div>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="bg-white rounded-2xl shadow-xl p-8 border border-gray-200">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Participants</h2>
            {round.participants.length === 0 ? (
              <p className="text-gray-500 text-center py-8">No participants yet</p>
            ) : (
              <div className="space-y-3">
                {round.participants.map((participantId) => (
                  <div key={participantId} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <span className="font-medium text-gray-900">
                      {participantNames[participantId] || 'Loading...'}
                    </span>
                    {isUserCreator && participantId !== user?.uid && (
                      <button
                        onClick={() => removeUserFromRound(participantId, 'participant')}
                        className="px-3 py-1 bg-red-600 text-white rounded text-xs hover:bg-red-700 transition-colors"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl shadow-xl p-8 border border-gray-200">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Spectators</h2>
            {round.spectators.length === 0 ? (
              <p className="text-gray-500 text-center py-8">No spectators yet</p>
            ) : (
              <div className="space-y-3">
                {round.spectators.map((spectatorId) => (
                  <div key={spectatorId} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <span className="font-medium text-gray-900">
                      {spectatorNames[spectatorId] || 'Loading...'}
                    </span>
                    {isUserCreator && spectatorId !== user?.uid && (
                      <button
                        onClick={() => removeUserFromRound(spectatorId, 'spectator')}
                        className="px-3 py-1 bg-red-600 text-white rounded text-xs hover:bg-red-700 transition-colors"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {user && !isUserInRound && isRoundActive() && !isRoundFull && (
          <div className="bg-white rounded-2xl shadow-xl p-8 border border-gray-200 mt-8 text-center">
            <h3 className="text-xl font-bold text-gray-900 mb-4">Join This Round</h3>
            <div className="flex justify-center gap-4">
              <button
                onClick={async () => {
                  try {
                    const roundRef = doc(db, 'rounds', roundId);
                    await updateDoc(roundRef, {
                      participants: arrayUnion(user.uid)
                    });
                    setMessage('Successfully joined as participant!');
                    setTimeout(() => setMessage(''), 3000);
                  } catch (error) {
                    console.error('Error joining round:', error);
                    setMessage('Failed to join round. Please try again.');
                  }
                }}
                className="px-6 py-3 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-all duration-200 shadow-lg hover:shadow-xl font-semibold"
              >
                Join as Competitor
              </button>
              <button
                onClick={async () => {
                  try {
                    const roundRef = doc(db, 'rounds', roundId);
                    await updateDoc(roundRef, {
                      spectators: arrayUnion(user.uid)
                    });
                    setMessage('Successfully joined as spectator!');
                    setTimeout(() => setMessage(''), 3000);
                  } catch (error) {
                    console.error('Error joining round:', error);
                    setMessage('Failed to join round. Please try again.');
                  }
                }}
                className="px-6 py-3 bg-gray-600 text-white rounded-xl hover:bg-gray-700 transition-all duration-200 shadow-lg hover:shadow-xl font-semibold"
              >
                Join as Spectator
              </button>
            </div>
          </div>
        )}

        {user && isUserInRound && (
          <div className="bg-white rounded-2xl shadow-xl p-8 border border-gray-200 mt-8 text-center">
            <h3 className="text-xl font-bold text-gray-900 mb-4">You're in this round!</h3>
            <button
              onClick={handleLeaveRound}
              className="px-6 py-3 bg-red-600 text-white rounded-xl hover:bg-red-700 transition-all duration-200 shadow-lg hover:shadow-xl font-semibold"
            >
              Leave Round
            </button>
          </div>
        )}
      </div>
    </div>
  );
}