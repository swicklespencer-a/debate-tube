// WatchUploadForm.jsx - Form component for uploading debate videos and supporting documents
import React, { useState } from 'react';
import { db, auth, storage } from '../../firebase';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { collection, addDoc, serverTimestamp, doc, getDoc } from 'firebase/firestore';

export default function WatchUploadForm({ onUploaded }) {
  const [title, setTitle] = useState('');
  const [file, setFile] = useState(null);
  const [affDoc, setAffDoc] = useState(null);
  const [negDoc, setNegDoc] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [uploadProgress, setUploadProgress] = useState(0);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!file || !title || !affDoc || !negDoc) {
      setError('Title, video, aff document, and neg document are all required');
      return;
    }
    setLoading(true);
    setUploadProgress(0);
    try {
      const user = auth.currentUser;
      if (!user) throw new Error('Not logged in');

      const timestamp = Date.now();
      const userPrefix = `${user.uid}_${timestamp}`;

      setUploadProgress(10);

      const videoRef = ref(storage, `watchVideos/${userPrefix}_${file.name}`);
      await uploadBytes(videoRef, file);
      const videoURL = await getDownloadURL(videoRef);
      setUploadProgress(40);

      const affDocRef = ref(storage, `watchDocuments/${userPrefix}_aff_${affDoc.name}`);
      await uploadBytes(affDocRef, affDoc);
      const affDocURL = await getDownloadURL(affDocRef);
      setUploadProgress(70);

      const negDocRef = ref(storage, `watchDocuments/${userPrefix}_neg_${negDoc.name}`);
      await uploadBytes(negDocRef, affDoc);
      const negDocURL = await getDownloadURL(negDocRef);
      setUploadProgress(90);

      const userDoc = await getDoc(doc(db, 'users', user.uid));
      const userData = userDoc.data();
      const uploaderName = userData?.fullName || user.displayName || user.email?.split('@')[0] || 'Anonymous';

      await addDoc(collection(db, 'watchUploads'), {
        title,
        videoURL,
        affDocURL,
        negDocURL,
        affDocName: affDoc.name,
        negDocName: negDoc.name,
        uploaderId: user.uid,
        uploaderName,
        uploadedAt: serverTimestamp(),
      });

      setUploadProgress(100);
      setTitle('');
      setFile(null);
      setAffDoc(null);
      setNegDoc(null);
      if (onUploaded) onUploaded();
    } catch (err) {
      setError(err.message);
    }
    setLoading(false);
    setUploadProgress(0);
  }

  return (
    <div className="bg-white rounded-2xl shadow-lg border border-gray-200 overflow-hidden">
      <div className="bg-sky-50 px-8 py-6 border-b border-gray-200">
        <h3 className="text-2xl font-bold text-gray-900 mb-2">Upload Debate Video</h3>
        <p className="text-gray-600">
          Share your debate round with the community and unlock access to all content
        </p>
      </div>

      <form onSubmit={handleSubmit} className="p-8 space-y-6">
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-3">
            Video Title
          </label>
          <input
            type="text"
            placeholder="Format: [Round TYPE] Date: AFF NAME vs NEG NAME"
            value={title}
            onChange={e => setTitle(e.target.value)}
            className="w-full border-2 border-gray-300 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition-colors"
            disabled={loading}
          />
          <p className="text-xs text-gray-500 mt-2">
            Use a clear, descriptive title that follows the format shown above
          </p>
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-3">
            Video File
          </label>
          <div className="relative">
            <input
              type="file"
              accept="video/*"
              onChange={e => setFile(e.target.files[0])}
              className="w-full border-2 border-dashed border-gray-300 rounded-xl px-4 py-8 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition-colors file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-sky-50 file:text-sky-700 hover:file:bg-sky-100"
              disabled={loading}
            />
            {file && (
              <div className="mt-3 p-3 bg-gray-50 rounded-lg">
                <p className="text-sm text-gray-700">
                  <span className="font-medium">Selected:</span> {file.name} ({(file.size / 1024 / 1024).toFixed(1)} MB)
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-3">
              Affirmative Document
            </label>
            <div className="relative">
              <input
                type="file"
                accept=".pdf,.doc,.docx,.txt"
                onChange={e => setAffDoc(e.target.files[0])}
                className="w-full border-2 border-dashed border-green-300 rounded-xl px-4 py-6 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-colors file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-green-50 file:text-green-700 hover:file:bg-green-100"
                disabled={loading}
              />
              {affDoc && (
                <div className="mt-2 p-2 bg-green-50 rounded-lg">
                  <p className="text-sm text-green-700 font-medium">{affDoc.name}</p>
                </div>
              )}
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-3">
              Negative Document
            </label>
            <div className="relative">
              <input
                type="file"
                accept=".pdf,.doc,.docx,.txt"
                onChange={e => setNegDoc(e.target.files[0])}
                className="w-full border-2 border-dashed border-red-300 rounded-xl px-4 py-6 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500 transition-colors file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-red-50 file:text-red-700 hover:file:bg-red-100"
                disabled={loading}
              />
              {negDoc && (
                <div className="mt-2 p-2 bg-red-50 rounded-lg">
                  <p className="text-sm text-red-700 font-medium">{negDoc.name}</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {loading && (
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Uploading...</span>
              <span className="text-sky-600 font-medium">{uploadProgress}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-3">
              <div 
                className="bg-sky-600 h-3 rounded-full transition-all duration-300"
                style={{ width: `${uploadProgress}%` }}
              ></div>
            </div>
          </div>
        )}

        {error && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-xl">
            <p className="text-red-800 font-medium">{error}</p>
          </div>
        )}

        <button
          type="submit"
          disabled={loading || !title || !file || !affDoc || !negDoc}
          className="w-full bg-sky-600 text-white px-6 py-4 rounded-xl hover:bg-sky-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-all duration-200 shadow-lg hover:shadow-xl font-semibold text-lg"
        >
          {loading ? (
            <span className="flex items-center justify-center">
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-3"></div>
              Uploading...
            </span>
          ) : (
            'Upload Video & Documents'
          )}
        </button>

        <div className="text-center text-sm text-gray-500">
          <p>By uploading, you agree to share your content with the DebateTube community.</p>
          <p className="mt-1">Supported formats: MP4, MOV, AVI for videos • PDF, DOC, DOCX, TXT for documents</p>
        </div>
      </form>
    </div>
  );
}