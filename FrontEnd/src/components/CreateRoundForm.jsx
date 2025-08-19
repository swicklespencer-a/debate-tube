// Component for creating new debate rounds
import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  collection,
  addDoc,
  serverTimestamp,
  doc,
  updateDoc,
  arrayUnion,
  arrayRemove
} from 'firebase/firestore';
import { db, auth } from '../firebase';

export default function CreateRoundForm() {
  const [name, setName] = useState('');
  const [dateTime, setDateTime] = useState('');
  const [eventType, setEventType] = useState('Lincoln-Douglas');
  const [maxCompetitors, setMaxCompetitors] = useState(2);
  const [isPublic, setIsPublic] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [zoomMeetingData, setZoomMeetingData] = useState(null);
  const [joinUrl, setJoinUrl] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    if (!auth.currentUser) {
      navigate('/login');
    }
  }, [navigate]);

  const generateZoomMeeting = () => {
    const meetingId = Math.random().toString(36).substring(2, 13);
    const meetingCode = Math.random().toString(36).substring(2, 8).toUpperCase();
    const password = Math.random().toString(36).substring(2, 6);
    
    setZoomMeetingData({
      meetingId,
      meetingCode,
      password,
      joinUrl: null,
      isPlaceholder: true
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    if (!name || !dateTime) {
      setError('Please fill in all required fields.');
      setLoading(false);
      return;
    }

    if (zoomMeetingData && !joinUrl) {
      setError('Please paste the Zoom join URL after generating the meeting.');
      setLoading(false);
      return;
    }

    try {
      const user = auth.currentUser;
      const roundData = {
        name,
        dateTime: new Date(dateTime),
        eventType,
        maxCompetitors,
        isPublic,
        creatorId: user.uid,
        creatorName: user.displayName || user.email?.split('@')[0] || 'Anonymous',
        createdAt: serverTimestamp(),
        participants: [],
        spectators: [],
        joinRequests: [],
        status: 'upcoming'
      };

      if (zoomMeetingData) {
        roundData.zoomMeeting = {
          ...zoomMeetingData,
          joinUrl: joinUrl || null
        };
      }

      const docRef = await addDoc(collection(db, 'rounds'), roundData);
      
      if (zoomMeetingData) {
        await updateDoc(docRef, {
          'zoomMeeting.joinUrl': joinUrl
        });
      }

      setSuccess(true);
      setTimeout(() => {
        navigate(`/round/${docRef.id}`);
      }, 2000);

    } catch (error) {
      console.error('Error creating round:', error);
      setError('Failed to create round. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="bg-white rounded-2xl shadow-xl p-12 text-center max-w-md">
          <div className="w-16 h-16 bg-gradient-to-r from-green-500 to-emerald-500 rounded-full mx-auto mb-6 flex items-center justify-center">
            <div className="w-8 h-8 text-white font-bold text-xl">✓</div>
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Round Created Successfully!</h2>
          <p className="text-gray-600 mb-6">Redirecting to your new round...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
      <div className="max-w-4xl mx-auto px-6 py-16">
        <div className="bg-white rounded-2xl shadow-xl p-8 border border-gray-200">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">Create New Round</h1>
              <p className="text-gray-600">Set up a new debate practice session</p>
            </div>
            <Link
              to="/practice"
              className="inline-flex items-center px-6 py-3 bg-gray-600 text-white rounded-xl hover:bg-gray-700 transition-all duration-200 shadow-lg hover:shadow-xl font-semibold"
            >
              Back to Practice
            </Link>
          </div>

          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-red-800">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-3">
                  Round Name *
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all duration-200"
                  placeholder="Enter round name"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-3">
                  Date & Time *
                </label>
                <input
                  type="datetime-local"
                  value={dateTime}
                  onChange={(e) => setDateTime(e.target.value)}
                  required
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all duration-200"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-3">
                  Event Type
                </label>
                <select
                  value={eventType}
                  onChange={(e) => setEventType(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all duration-200"
                >
                  <option value="Lincoln-Douglas">Lincoln-Douglas</option>
                  <option value="Policy">Policy</option>
                  <option value="Public Forum">Public Forum</option>
                  <option value="Congressional">Congressional</option>
                  <option value="World Schools">World Schools</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-3">
                  Max Competitors
                </label>
                <select
                  value={maxCompetitors}
                  onChange={(e) => setMaxCompetitors(parseInt(e.target.value))}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all duration-200"
                >
                  <option value={2}>2 (1v1)</option>
                  <option value={4}>4 (2v2)</option>
                  <option value={6}>6 (3v3)</option>
                  <option value={8}>8 (4v4)</option>
                </select>
              </div>
            </div>

            <div className="flex items-center">
              <input
                type="checkbox"
                id="isPublic"
                checked={isPublic}
                onChange={(e) => setIsPublic(e.target.checked)}
                className="w-4 h-4 text-indigo-600 border-gray-300 rounded focus:ring-indigo-500"
              />
              <label htmlFor="isPublic" className="ml-2 text-sm text-gray-700">
                Make this round public (visible to all users)
              </label>
            </div>

            <div className="border-t border-gray-200 pt-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Zoom Meeting Setup</h3>
              
              {!zoomMeetingData ? (
                <button
                  type="button"
                  onClick={generateZoomMeeting}
                  className="inline-flex items-center px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl hover:from-blue-700 hover:to-indigo-700 transition-all duration-200 shadow-lg hover:shadow-xl font-semibold"
                >
                  Generate Zoom Meeting
                </button>
              ) : (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Meeting Code</label>
                      <input
                        type="text"
                        value={zoomMeetingData.meetingCode}
                        readOnly
                        className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg text-center font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Password</label>
                      <input
                        type="text"
                        value={zoomMeetingData.password}
                        readOnly
                        className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg text-center font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Meeting ID</label>
                      <input
                        type="text"
                        value={zoomMeetingData.meetingId}
                        readOnly
                        className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg text-center font-mono"
                      />
                    </div>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-3">
                      Zoom Join URL *
                    </label>
                    <input
                      type="url"
                      value={joinUrl}
                      onChange={(e) => setJoinUrl(e.target.value)}
                      required
                      className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all duration-200"
                      placeholder="Paste the Zoom join URL here"
                    />
                    <p className="text-sm text-gray-500 mt-2">
                      After scheduling your Zoom meeting, copy the join URL and paste it here.
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div className="pt-6">
              <button
                type="submit"
                disabled={loading || !name || !dateTime || (zoomMeetingData && !joinUrl)}
                className="w-full px-8 py-4 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl hover:from-indigo-700 hover:to-purple-700 transition-all duration-200 shadow-lg hover:shadow-xl font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Creating Round...' : 'Create Round'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}