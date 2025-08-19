// Main page for viewing and joining debate practice rounds
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { db, auth } from '../firebase';
import { 
  collection, 
  query, 
  where, 
  getDocs, 
  doc, 
  updateDoc, 
  arrayUnion, 
  arrayRemove,
  onSnapshot,
  orderBy
} from 'firebase/firestore';

export default function Practice() {
  const [rounds, setRounds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [message, setMessage] = useState('');
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(user => {
      setCurrentUser(user);
      if (user) {
        fetchUserProfile(user.uid);
      }
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (currentUser) {
      fetchRounds();
    }
  }, [currentUser, filter]);

  const fetchUserProfile = async (userId) => {
    try {
      const userDoc = await getDocs(doc(db, 'users', userId));
      if (userDoc.exists()) {
        setUserProfile(userDoc.data());
      }
    } catch (error) {
      console.error('Error fetching user profile:', error);
    }
  };

  const fetchRounds = async () => {
    try {
      let q;
      if (filter === 'my-rounds') {
        q = query(
          collection(db, 'rounds'),
          where('creatorId', '==', currentUser.uid),
          orderBy('dateTime', 'desc')
        );
      } else if (filter === 'joined') {
        q = query(
          collection(db, 'rounds'),
          where('participants', 'array-contains', currentUser.uid),
          orderBy('dateTime', 'desc')
        );
      } else {
        q = query(
          collection(db, 'rounds'),
          where('isPublic', '==', true),
          orderBy('dateTime', 'desc')
        );
      }

      const unsubscribe = onSnapshot(q, (snapshot) => {
        const roundsData = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
        setRounds(roundsData);
        setLoading(false);
      });

      return unsubscribe;
    } catch (error) {
      console.error('Error fetching rounds:', error);
      setLoading(false);
    }
  };

  const joinRound = async (roundId, role = 'participant') => {
    if (!currentUser) {
      setMessage('Please log in to join rounds.');
      return;
    }

    try {
      const roundRef = doc(db, 'rounds', roundId);
      
      if (role === 'participant') {
        const roundData = rounds.find(r => r.id === roundId);
        if (roundData.participants.length >= roundData.maxCompetitors) {
          setMessage('This round is full. You can join as a spectator instead.');
          return;
        }
        
        await updateDoc(roundRef, {
          participants: arrayUnion(currentUser.uid),
          joinRequests: arrayRemove(currentUser.uid)
        });
        setMessage('Successfully joined as participant!');
      } else {
        await updateDoc(roundRef, {
          spectators: arrayUnion(currentUser.uid),
          joinRequests: arrayRemove(currentUser.uid)
        });
        setMessage('Successfully joined as spectator!');
      }
    } catch (error) {
      console.error('Error joining round:', error);
      setMessage('Failed to join round. Please try again.');
    }
  };

  const requestToJoin = async (roundId) => {
    if (!currentUser) {
      setMessage('Please log in to request to join.');
      return;
    }

    try {
      const roundRef = doc(db, 'rounds', roundId);
      await updateDoc(roundRef, {
        joinRequests: arrayUnion(currentUser.uid)
      });
      setMessage('Request sent! The host will review and approve.');
    } catch (error) {
      console.error('Error sending request:', error);
      setMessage('Failed to send request. Please try again.');
    }
  };

  const acceptRequest = async (roundId, userId) => {
    try {
      const roundRef = doc(db, 'rounds', roundId);
      const roundData = rounds.find(r => r.id === roundId);
      
      if (roundData.participants.length >= roundData.maxCompetitors) {
        setMessage('Round is full. Cannot accept more participants.');
        return;
      }

      await updateDoc(roundRef, {
        participants: arrayUnion(userId),
        joinRequests: arrayRemove(userId)
      });

      if (roundData.participants.length + 1 >= roundData.maxCompetitors) {
        await updateDoc(roundRef, {
          joinRequests: []
        });
      }

      setMessage('Request accepted!');
    } catch (error) {
      console.error('Error accepting request:', error);
      setMessage('Failed to accept request. Please try again.');
    }
  };

  const rejectRequest = async (roundId, userId) => {
    try {
      const roundRef = doc(db, 'rounds', roundId);
      await updateDoc(roundRef, {
        joinRequests: arrayRemove(userId)
      });
      setMessage('Request rejected.');
    } catch (error) {
      console.error('Error rejecting request:', error);
      setMessage('Failed to reject request. Please try again.');
    }
  };

  const isUserInRound = (round) => {
    if (!currentUser) return false;
    return round.participants.includes(currentUser.uid) || 
           round.spectators.includes(currentUser.uid);
  };

  const hasUserRequested = (round) => {
    if (!currentUser) return false;
    return round.joinRequests.includes(currentUser.uid);
  };

  const isUserCreator = (round) => {
    if (!currentUser) return false;
    return round.creatorId === currentUser.uid;
  };

  const formatDateTime = (dateTime) => {
    if (!dateTime) return 'Date not set';
    const date = dateTime.toDate ? dateTime.toDate() : new Date(dateTime);
    return date.toLocaleString();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="bg-white rounded-2xl shadow-xl p-12 text-center">
          <div className="w-16 h-16 bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full mx-auto mb-6 animate-pulse"></div>
          <p className="text-gray-600">Loading practice rounds...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
      <div className="max-w-7xl mx-auto px-6 py-16">
        <div className="bg-white rounded-2xl shadow-xl p-8 border border-gray-200 mb-8">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
            <div>
              <h1 className="text-4xl font-bold text-gray-900 mb-2">Practice Rounds</h1>
              <p className="text-gray-600 text-lg">
                Join live debate practice sessions or create your own
              </p>
            </div>
            <Link
              to="/create-round"
              className="inline-flex items-center px-6 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl hover:from-indigo-700 hover:to-purple-700 transition-all duration-200 shadow-lg hover:shadow-xl font-semibold"
            >
              Create New Round
            </Link>
          </div>
        </div>

        {message && (
          <div className="bg-white rounded-2xl shadow-lg p-6 mb-8 border border-gray-200">
            <p className="text-gray-800">{message}</p>
          </div>
        )}

        <div className="bg-white rounded-2xl shadow-lg p-8 border border-gray-200 mb-8">
          <div className="flex flex-wrap gap-4 mb-6">
            <button
              onClick={() => setFilter('all')}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                filter === 'all' 
                  ? 'bg-indigo-600 text-white' 
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              All Rounds
            </button>
            <button
              onClick={() => setFilter('my-rounds')}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                filter === 'my-rounds' 
                  ? 'bg-indigo-600 text-white' 
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              My Rounds
            </button>
            <button
              onClick={() => setFilter('joined')}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                filter === 'joined' 
                  ? 'bg-indigo-600 text-white' 
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Joined Rounds
            </button>
          </div>

          {rounds.length === 0 ? (
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-gradient-to-r from-gray-100 to-gray-200 rounded-full mx-auto mb-4 flex items-center justify-center">
                <div className="w-0 h-0 border-l-[12px] border-l-gray-400 border-y-[8px] border-y-transparent"></div>
              </div>
              <h3 className="text-lg font-semibold text-gray-700 mb-2">No rounds found</h3>
              <p className="text-gray-500">
                {filter === 'all' ? 'No public rounds available. Create the first one!' :
                 filter === 'my-rounds' ? "You haven't created any rounds yet." :
                 "You haven't joined any rounds yet."}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {rounds.map((round) => (
                <RoundCard
                  key={round.id}
                  round={round}
                  currentUser={currentUser}
                  userProfile={userProfile}
                  isUserInRound={isUserInRound(round)}
                  hasUserRequested={hasUserRequested(round)}
                  isUserCreator={isUserCreator(round)}
                  onJoin={joinRound}
                  onRequest={requestToJoin}
                  onAccept={acceptRequest}
                  onReject={rejectRequest}
                  formatDateTime={formatDateTime}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function RoundCard({ 
  round, 
  currentUser, 
  userProfile, 
  isUserInRound, 
  hasUserRequested, 
  isUserCreator,
  onJoin, 
  onRequest, 
  onAccept, 
  onReject,
  formatDateTime 
}) {
  const isRoundFull = round.participants.length >= round.maxCompetitors;
  const isRoundActive = new Date(round.dateTime?.toDate?.() || round.dateTime) > new Date();

  return (
    <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-200 hover:shadow-xl transition-shadow duration-200">
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <h3 className="text-xl font-bold text-gray-900 mb-2">{round.name}</h3>
          <p className="text-gray-600 mb-3">{round.eventType}</p>
          <div className="flex items-center gap-4 text-sm text-gray-500">
            <span>📅 {formatDateTime(round.dateTime)}</span>
            <span>👥 {round.participants.length}/{round.maxCompetitors} participants</span>
            <span>👀 {round.spectators.length} spectators</span>
          </div>
        </div>
        <div className="ml-4">
          {isRoundFull && (
            <span className="inline-flex items-center px-3 py-1 bg-red-100 text-red-800 rounded-full text-sm font-medium">
              Round Full
            </span>
          )}
        </div>
      </div>

      <div className="mb-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium text-gray-700">Participants</span>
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

      {round.zoomMeeting && (
        <div className="mb-4 p-3 bg-blue-50 rounded-lg border border-blue-200">
          <p className="text-sm text-blue-800">
            <span className="font-medium">Zoom Meeting:</span> {round.zoomMeeting.meetingCode} | 
            Password: {round.zoomMeeting.password}
          </p>
          {round.zoomMeeting.joinUrl && (
            <a
              href={round.zoomMeeting.joinUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block mt-2 text-blue-600 hover:text-blue-800 text-sm font-medium"
            >
              Join Meeting →
            </a>
          )}
        </div>
      )}

      {isUserCreator && round.joinRequests.length > 0 && (
        <div className="mb-4 p-3 bg-yellow-50 rounded-lg border border-yellow-200">
          <p className="text-sm text-yellow-800 font-medium mb-2">
            Join Requests ({round.joinRequests.length})
          </p>
          <div className="space-y-2">
            {round.joinRequests.map((userId) => (
              <div key={userId} className="flex items-center justify-between">
                <span className="text-sm text-yellow-700">{userId}</span>
                <div className="flex gap-2">
                  <button
                    onClick={() => onAccept(round.id, userId)}
                    disabled={isRoundFull}
                    className="px-3 py-1 bg-green-600 text-white rounded text-xs hover:bg-green-700 disabled:opacity-50"
                  >
                    Accept
                  </button>
                  <button
                    onClick={() => onReject(round.id, userId)}
                    className="px-3 py-1 bg-red-600 text-white rounded text-xs hover:bg-red-700"
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex items-center justify-between">
        <Link
          to={`/round/${round.id}`}
          className="text-indigo-600 hover:text-indigo-800 font-medium text-sm"
        >
          View Details →
        </Link>

        {currentUser && !isUserInRound && isRoundActive && (
          <div className="flex gap-2">
            {!isRoundFull && (
              <button
                onClick={() => onJoin(round.id, 'participant')}
                disabled={hasUserRequested}
                className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 text-sm font-medium"
              >
                {hasUserRequested ? 'Requested' : 'Join as Competitor'}
              </button>
            )}
            <button
              onClick={() => onJoin(round.id, 'spectator')}
              disabled={hasUserRequested}
              className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 disabled:opacity-50 text-sm font-medium"
            >
              {hasUserRequested ? 'Requested' : 'Join as Spectator'}
            </button>
          </div>
        )}

        {!currentUser && (
          <Link
            to="/login"
            className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 text-sm font-medium"
          >
            Login to Join
          </Link>
        )}
      </div>
    </div>
  );
}