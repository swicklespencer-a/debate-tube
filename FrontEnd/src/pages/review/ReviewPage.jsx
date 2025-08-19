// Premium coaching review page with expert analysis and credit-based services
import React, { useState, useEffect } from 'react';

const auth = {
  onAuthStateChanged: (callback) => {
    setTimeout(() => callback({ uid: 'user123' }), 100);
    return () => {};
  }
};

const db = {
};

const doc = () => ({});

const getDoc = async () => ({ 
  exists: () => true, 
  data: () => ({ credits: 0 })
});

const updateDoc = async () => {};

const coaches = [
  { 
    id: 'spencer', 
    name: 'Spencer Swickle',
    specialty: 'Lincoln-Douglas',
    experience: 'Won TOC, Student won TOC',
    bio: 'Specializes in philosophy and theory arguments.'
  },
  { 
    id: 'aidan', 
    name: 'Aidan Etkin',
    specialty: 'Lincoln-Douglas and Policy',
    experience: 'Students ranked #1 in coaches poll and won glenbrooks',
    bio: 'Specializes in K arguments.'
  },
];

const bundles = [
  {
    id: 'credits_1',
    credits: 1,
    price: '30.00',
    currency: 'USD',
    description: '1 Coaching Credit',
    popular: false,
    savings: null,
    hostedButtonId: 'KJ56BDXDCXY8L',
  },
  {
    id: 'credits_3',
    credits: 3,
    price: '80.00',
    currency: 'USD',
    subscriptionUrl: 'https://www.paypal.com/webapps/billing/plans/subscribe?plan_id=P-67C595626R902214JNCJM5ZQ',
    description: '3 Coaching Credits',
    popular: true,
    savings: '$10',
    hostedButtonId: 'TS7HK7VYL2LML',
  },
  {
    id: 'credits_5',
    credits: 5,
    price: '125.00',
    currency: 'USD',
    subscriptionUrl: 'https://www.paypal.com/webapps/billing/plans/subscribe?plan_id=P-16N822416W560382CNCJM6GA',
    description: '5 Coaching Credits',
    popular: false,
    savings: '$25',
    hostedButtonId: '6RNZSW5MWXQCQ',
  },
];

export default function ReviewPage() {
  const [user, setUser] = useState(null);
  const [credits, setCredits] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    const unsub = auth.onAuthStateChanged(async u => {
      setUser(u);
      if (u) {
        const snap = await getDoc(doc(db, 'users', u.uid));
        setCredits(snap.exists() ? snap.data().credits || 0 : 0);
      }
      setLoading(false);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('paypal') === 'success') {
      setSuccessMessage('Payment successful! Your credits will be added shortly.');
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, []);

  const handlePurchase = async (bundle) => {
    try {
      if (bundle.subscriptionUrl) {
        window.open(bundle.subscriptionUrl, '_blank');
      } else {
        setError('Purchase option not available for this bundle.');
      }
    } catch (error) {
      setError('Failed to process purchase. Please try again.');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="bg-white rounded-2xl shadow-xl p-12 text-center">
          <div className="w-16 h-16 bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full mx-auto mb-6 animate-pulse"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="bg-white rounded-2xl shadow-xl p-12 text-center max-w-md">
          <div className="w-16 h-16 bg-gradient-to-r from-red-500 to-pink-500 rounded-full mx-auto mb-6 flex items-center justify-center">
            <div className="w-8 h-8 text-white font-bold text-xl">❌</div>
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Login Required</h2>
          <p className="text-gray-600">Please log in to access coaching services.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
      <div className="max-w-7xl mx-auto px-6 py-16">
        <div className="text-center mb-16">
          <h1 className="text-5xl font-bold text-gray-900 mb-6">
            Premium <span className="bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">Coaching</span>
          </h1>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Get personalized feedback from top debate coaches and improve your skills with expert analysis
          </p>
        </div>

        {successMessage && (
          <div className="bg-white rounded-2xl shadow-lg p-6 mb-8 border border-gray-200">
            <p className="text-gray-800">{successMessage}</p>
          </div>
        )}

        {error && (
          <div className="bg-white rounded-2xl shadow-lg p-6 mb-8 border border-gray-200">
            <p className="text-red-800">{error}</p>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-16">
          <div className="bg-white rounded-2xl shadow-xl p-8 border border-gray-200">
            <h2 className="text-3xl font-bold text-gray-900 mb-6">Your Credits</h2>
            <div className="text-center mb-8">
              <div className="w-24 h-24 bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full mx-auto mb-4 flex items-center justify-center">
                <span className="text-white font-bold text-3xl">{credits}</span>
              </div>
              <p className="text-gray-600">Available Coaching Credits</p>
            </div>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                <span className="font-medium text-gray-900">Credits Used</span>
                <span className="text-gray-600">0</span>
              </div>
              <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                <span className="font-medium text-gray-900">Total Earned</span>
                <span className="text-gray-600">{credits}</span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-xl p-8 border border-gray-200">
            <h2 className="text-3xl font-bold text-gray-900 mb-6">Available Coaches</h2>
            <div className="space-y-6">
              {coaches.map((coach) => (
                <div key={coach.id} className="p-6 bg-gray-50 rounded-xl border border-gray-200">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h3 className="text-xl font-bold text-gray-900 mb-2">{coach.name}</h3>
                      <p className="text-gray-600 mb-2">{coach.specialty}</p>
                      <p className="text-sm text-gray-500 mb-3">{coach.experience}</p>
                      <p className="text-gray-700">{coach.bio}</p>
                    </div>
                    <div className="text-right">
                      <span className="inline-flex items-center px-3 py-1 bg-indigo-100 text-indigo-800 rounded-full text-sm font-medium">
                        Available
                      </span>
                    </div>
                  </div>
                  <button
                    disabled={credits < 1}
                    className={`w-full px-6 py-3 rounded-lg font-semibold transition-all duration-200 ${
                      credits >= 1
                        ? 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-lg hover:shadow-xl'
                        : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    }`}
                  >
                    {credits >= 1 ? 'Book Session (1 Credit)' : 'Insufficient Credits'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-xl p-8 border border-gray-200">
          <h2 className="text-3xl font-bold text-gray-900 mb-8 text-center">Purchase Credits</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {bundles.map((bundle) => (
              <div
                key={bundle.id}
                className={`relative bg-white rounded-2xl shadow-lg p-8 border-2 transition-all duration-300 hover:shadow-xl ${
                  bundle.popular 
                    ? 'border-yellow-400 ring-4 ring-yellow-100' 
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                {bundle.popular && (
                  <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                    <span className="bg-gradient-to-r from-yellow-500 to-orange-500 text-white px-6 py-2 rounded-full text-sm font-bold shadow-lg">
                      Best Value
                    </span>
                  </div>
                )}

                <div className="text-center">
                  <h3 className="text-2xl font-bold text-gray-900 mb-2">{bundle.description}</h3>
                  <div className="mb-6">
                    <span className="text-4xl font-bold text-gray-900">${bundle.price}</span>
                    {bundle.savings && (
                      <span className="text-green-600 ml-2">({bundle.savings} off)</span>
                    )}
                  </div>

                  {bundle.subscriptionUrl ? (
                    <button
                      onClick={() => handlePurchase(bundle)}
                      className="w-full px-6 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-lg hover:from-indigo-700 hover:to-purple-700 transition-all duration-200 shadow-lg hover:shadow-xl font-semibold"
                    >
                      Subscribe Now
                    </button>
                  ) : (
                    <button
                      onClick={() => handlePurchase(bundle)}
                      className="w-full px-6 py-3 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-all duration-200 shadow-lg hover:shadow-xl font-semibold"
                    >
                      Purchase Credits
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}