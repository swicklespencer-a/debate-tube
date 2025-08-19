// Premium membership plans and subscription management page
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { auth, db } from '../../firebase';
import { 
  doc,
  getDoc
} from 'firebase/firestore';

const memberships = [
  {
    id: 'basic',
    name: 'Basic',
    price: '15.00',
    currency: 'USD',
    subscriptionUrl: 'https://www.paypal.com/webapps/billing/plans/subscribe?plan_id=P-84052492DM849373PNCJM5KI',
    description: 'Basic DebateTube Membership',
    features: [
      '4 exclusive demonstrative debates between top competitors and coaches',
      'Each covers a popular argument interaction',
      'Designed to illustrate the intricacies, concepts, and substance of common positions'
    ],
    gradient: 'from-slate-700 to-slate-800',
    textColor: 'text-white',
    popular: false,
  },
  {
    id: 'premium',
    name: 'Premium',
    price: '50.00',
    currency: 'USD',
    subscriptionUrl: 'https://www.paypal.com/webapps/billing/plans/subscribe?plan_id=P-67C595626R902214JNCJM5ZQ',
    description: 'Premium DebateTube Membership',
    features: [
      'All basic features',
      '5+ hours of educational content',
      'Nationally acclaimed coaches break down each demo debate, providing professional insight and strategic advice',
    ],
    gradient: 'from-sky-500 to-sky-600',
    textColor: 'text-white',
    popular: true,
  },
  {
    id: 'premium_plus',
    name: 'Premium +',
    price: '75.00',
    currency: 'USD',
    subscriptionUrl: 'https://www.paypal.com/webapps/billing/plans/subscribe?plan_id=P-16N822416W560382CNCJM6GA',
    description: 'Premium Plus DebateTube Membership',
    features: [
      'All premium features',
      '2 VOD Reviews (70% discount)',
      'Priority support'
    ],
    gradient: 'from-yellow-500 to-yellow-600',
    textColor: 'text-white',
    popular: false,
  },
];

function MembershipPage() {
  const [currentUser, setCurrentUser] = useState(null);
  const [userMembership, setUserMembership] = useState(null);
  const [loading, setLoading] = useState(true);
  const [successMessage, setSuccess] = useState('');
  
  const membershipHierarchy = {
    'basic': 1,
    'premium': 2,
    'premium_plus': 3
  };

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(user => {
      setCurrentUser(user);
      if (user) {
        fetchUserMembership(user.uid);
      } else {
        setLoading(false);
      }
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('paypal') === 'success') {
      setSuccess('Payment successful! Your membership will be activated shortly.');
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, []);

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

  const getMembershipTier = (tier) => {
    if (!tier) return null;
    return memberships.find(m => m.id === tier);
  };

  const canAccessTier = (requiredTier) => {
    if (!userMembership) return false;
    return membershipHierarchy[userMembership] >= membershipHierarchy[requiredTier];
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="bg-white rounded-2xl shadow-xl p-12 text-center">
          <div className="w-16 h-16 bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full mx-auto mb-6 animate-pulse"></div>
          <p className="text-gray-600">Loading membership...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
      <div className="max-w-7xl mx-auto px-6 py-16">
        <div className="text-center mb-16">
          <h1 className="text-5xl font-bold text-gray-900 mb-6">
            Choose Your <span className="bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">Membership</span>
          </h1>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Unlock premium debate content, expert analysis, and exclusive resources to elevate your debate skills
          </p>
        </div>

        {successMessage && (
          <div className="bg-white rounded-2xl shadow-lg p-6 mb-8 border border-gray-200">
            <p className="text-gray-800">{successMessage}</p>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-16">
          {memberships.map((membership) => {
            const userTier = getMembershipTier(userMembership);
            const hasAccess = canAccessTier(membership.id);
            const isCurrentTier = userMembership === membership.id;
            
            return (
              <div
                key={membership.id}
                className={`relative bg-white rounded-2xl shadow-xl p-8 border-2 transition-all duration-300 hover:shadow-2xl ${
                  membership.popular 
                    ? 'border-yellow-400 ring-4 ring-yellow-100' 
                    : 'border-gray-200 hover:border-gray-300'
                } ${
                  isCurrentTier ? 'ring-4 ring-indigo-200 border-indigo-400' : ''
                }`}
              >
                {membership.popular && (
                  <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                    <span className="bg-gradient-to-r from-yellow-500 to-orange-500 text-white px-6 py-2 rounded-full text-sm font-bold shadow-lg">
                      Most Popular
                    </span>
                  </div>
                )}

                {isCurrentTier && (
                  <div className="absolute -top-4 right-4">
                    <span className="bg-indigo-600 text-white px-4 py-2 rounded-full text-sm font-bold">
                      Current Plan
                    </span>
                  </div>
                )}

                <div className="text-center">
                  <h3 className="text-2xl font-bold text-gray-900 mb-2">{membership.name}</h3>
                  <div className="mb-6">
                    <span className="text-4xl font-bold text-gray-900">${membership.price}</span>
                    <span className="text-gray-600">/month</span>
                  </div>
                  <p className="text-gray-600 mb-6">{membership.description}</p>

                  <ul className="text-left space-y-3 mb-8">
                    {membership.features.map((feature, index) => (
                      <li key={index} className="flex items-start">
                        <div className="w-5 h-5 bg-green-100 rounded-full flex items-center justify-center mr-3 mt-0.5 flex-shrink-0">
                          <div className="w-2 h-2 bg-green-600 rounded-full"></div>
                        </div>
                        <span className="text-gray-700">{feature}</span>
                      </li>
                    ))}
                  </ul>

                  {hasAccess ? (
                    <div className="px-6 py-3 bg-green-100 text-green-800 rounded-lg font-medium">
                      ✓ You have access to this tier
                    </div>
                  ) : (
                    <a
                      href={membership.subscriptionUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`inline-block w-full px-6 py-3 rounded-lg font-semibold transition-all duration-200 shadow-lg hover:shadow-xl ${
                        membership.popular
                          ? 'bg-gradient-to-r from-yellow-500 to-orange-500 text-white hover:from-yellow-600 hover:to-orange-600'
                          : 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white hover:from-indigo-700 hover:to-purple-700'
                      }`}
                    >
                      Get {membership.name}
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="bg-white rounded-2xl shadow-xl p-8 border border-gray-200 text-center">
          <h2 className="text-3xl font-bold text-gray-900 mb-6">Ready to Elevate Your Debate Skills?</h2>
          <p className="text-lg text-gray-600 mb-8">
            Join thousands of debaters who are already improving with our premium content
          </p>
          {!currentUser ? (
            <Link
              to="/login"
              className="inline-flex items-center px-8 py-4 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl hover:from-indigo-700 hover:to-purple-700 transition-all duration-200 shadow-lg hover:shadow-xl font-semibold text-lg"
            >
              Get Started Today
            </Link>
          ) : (
            <Link
              to="/learn"
              className="inline-flex items-center px-8 py-4 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl hover:from-indigo-700 hover:to-purple-700 transition-all duration-200 shadow-lg hover:shadow-xl font-semibold text-lg"
            >
              Explore Premium Content
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

export default MembershipPage;