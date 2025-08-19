// PremiumPage.jsx - Premium content page with membership verification
import React, { useState, useEffect } from 'react';
import { auth, db } from '../../firebase';
import { doc, getDoc } from 'firebase/firestore';

export default function PremiumPage() {
  const [user, setUser] = useState(null);
  const [membership, setMembership] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = auth.onAuthStateChanged(async u => {
      setUser(u);
      if (!u) {
        setLoading(false);
        return;
      }
      const snap = await getDoc(doc(db, 'users', u.uid));
      if (snap.exists()) {
        setMembership(snap.data().membershipId);
      }
      setLoading(false);
    });
    return unsub;
  }, []);

  if (loading) return <p className="p-4">Loading...</p>;
  if (!user) return <p className="p-4">Please log in to access this page.</p>;

  const allowed = ['premium', 'premium_plus'];
  if (!allowed.includes(membership)) {
    return <p className="p-4">Upgrade to Premium to access this content.</p>;
  }

  return (
    <div className="p-4">
      <h2 className="text-2xl font-bold mb-4">Premium Content</h2>
      <p></p>
    </div>
  );
}