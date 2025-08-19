// PremiumContentViewer.jsx - Individual premium content viewing page with comments and access control
import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { db, auth } from '../firebase';
import { 
  doc, 
  getDoc, 
  updateDoc, 
  increment,
  collection,
  query,
  orderBy,
  onSnapshot,
  addDoc,
  serverTimestamp
} from 'firebase/firestore';

export default function PremiumContentViewer() {
  const { contentId } = useParams();
  const navigate = useNavigate();
  
  const [content, setContent] = useState(null);
  const [user, setUser] = useState(null);
  const [userMembership, setUserMembership] = useState(null);
  const [hasAccess, setHasAccess] = useState(false);
  const [loading, setLoading] = useState(true);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);

  const membershipHierarchy = {
    'basic': 1,
    'premium': 2,
    'premium_plus': 3
  };

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(user => {
      setUser(user);
      if (user) {
        fetchUserMembership(user.uid);
      } else {
        setLoading(false);
      }
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (contentId) {
      fetchContent();
      fetchComments();
    }
  }, [contentId]);

  useEffect(() => {
    if (content && userMembership) {
      checkAccess();
    }
  }, [content, userMembership]);

  const fetchUserMembership = async (userId) => {
    try {
      const userDoc = await getDoc(doc(db, 'users', userId));
      if (userDoc.exists()) {
        const userData = userDoc.data();
        setUserMembership(userData.membershipTier || null);
      }
    } catch (error) {
      console.error('Error fetching user membership:', error);
      setUserMembership(null);
    } finally {
      setLoading(false);
    }
  };

  const fetchContent = async () => {
    try {
      const contentDoc = await getDoc(doc(db, 'premiumContent', contentId));
      if (contentDoc.exists()) {
        const contentData = contentDoc.data();
        setContent(contentData);
        
        await updateDoc(doc(db, 'premiumContent', contentId), {
          views: increment(1)
        });
      } else {
        navigate('/premium');
      }
    } catch (error) {
      console.error('Error fetching content:', error);
      navigate('/premium');
    }
  };

  const fetchComments = () => {
    const commentsQuery = query(
      collection(db, 'premiumContent', contentId, 'comments'),
      orderBy('timestamp', 'desc')
    );

    const unsubscribe = onSnapshot(commentsQuery, (snapshot) => {
      const commentsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setComments(commentsData);
    });

    return unsubscribe;
  };

  const checkAccess = () => {
    if (!userMembership) {
      setHasAccess(false);
      return;
    }

    const requiredTier = content.membershipTier || 'basic';
    const userTierLevel = membershipHierarchy[userMembership] || 0;
    const requiredTierLevel = membershipHierarchy[requiredTier] || 1;

    setHasAccess(userTierLevel >= requiredTierLevel);
  };

  const handleCommentSubmit = async (e) => {
    e.preventDefault();
    if (!newComment.trim() || !user) return;

    setSubmittingComment(true);
    try {
      await addDoc(collection(db, 'premiumContent', contentId, 'comments'), {
        text: newComment.trim(),
        userId: user.uid,
        userName: user.displayName || user.email?.split('@')[0] || 'Anonymous',
        timestamp: serverTimestamp()
      });
      setNewComment('');
    } catch (error) {
      console.error('Error adding comment:', error);
    } finally {
      setSubmittingComment(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="bg-white rounded-2xl shadow-xl p-12 text-center">
          <div className="w-16 h-16 bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full mx-auto mb-6 animate-pulse"></div>
          <p className="text-gray-600">Loading content...</p>
        </div>
      </div>
    );
  }

  if (!hasAccess) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="bg-white rounded-2xl shadow-xl p-12 text-center max-w-md">
          <div className="w-16 h-16 bg-gradient-to-r from-red-500 to-pink-500 rounded-full mx-auto mb-6 flex items-center justify-center">
            <div className="w-8 h-8 text-white font-bold text-xl">🔒</div>
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Access Restricted</h2>
          <p className="text-gray-600 mb-6">
            This content requires {content?.membershipTier || 'premium'} membership.
          </p>
          <Link
            to="/learn"
            className="inline-flex items-center px-6 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl hover:from-indigo-700 hover:to-purple-700 transition-all duration-200 shadow-lg hover:shadow-xl font-semibold"
          >
            Upgrade Membership
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
      <div className="max-w-6xl mx-auto px-6 py-16">
        <div className="bg-white rounded-2xl shadow-xl p-8 border border-gray-200 mb-8">
          <div className="flex items-center justify-between mb-6">
            <Link
              to="/premium"
              className="inline-flex items-center px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
            >
              ← Back to Library
            </Link>
            <span className="inline-flex items-center px-3 py-1 bg-indigo-100 text-indigo-800 rounded-full text-sm font-medium">
              {content?.membershipTier || 'Basic'} Content
            </span>
          </div>

          <h1 className="text-4xl font-bold text-gray-900 mb-4">{content?.title}</h1>
          <p className="text-gray-600 text-lg mb-6">{content?.description}</p>

          {content?.videoUrl && (
            <div className="mb-8">
              <video
                controls
                className="w-full rounded-xl shadow-lg"
                src={content.videoUrl}
              >
                Your browser does not support the video tag.
              </video>
            </div>
          )}

          {content?.documentUrl && (
            <div className="mb-8">
              <h3 className="text-xl font-semibold text-gray-900 mb-4">Supporting Documents</h3>
              <a
                href={content.documentUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                📄 View Document
              </a>
            </div>
          )}

          <div className="flex items-center justify-between text-sm text-gray-500">
            <span>Views: {content?.views || 0}</span>
            <span>Added: {content?.createdAt?.toDate?.()?.toLocaleDateString() || 'Unknown'}</span>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-xl p-8 border border-gray-200">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Comments & Discussion</h2>
          
          {user && (
            <form onSubmit={handleCommentSubmit} className="mb-8">
              <div className="flex gap-4">
                <input
                  type="text"
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  placeholder="Share your thoughts..."
                  className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  disabled={submittingComment}
                />
                <button
                  type="submit"
                  disabled={!newComment.trim() || submittingComment}
                  className="px-6 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {submittingComment ? 'Posting...' : 'Post Comment'}
                </button>
              </div>
            </form>
          )}

          <div className="space-y-4">
            {comments.length === 0 ? (
              <p className="text-gray-500 text-center py-8">No comments yet. Be the first to share your thoughts!</p>
            ) : (
              comments.map((comment) => (
                <div key={comment.id} className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-medium text-gray-900">{comment.userName}</span>
                    <span className="text-sm text-gray-500">
                      {comment.timestamp?.toDate?.()?.toLocaleDateString() || 'Unknown'}
                    </span>
                  </div>
                  <p className="text-gray-700">{comment.text}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}