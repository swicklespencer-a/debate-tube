// Main landing page showcasing DebateTube's core features and value proposition
import React from "react";
import { Link } from "react-router-dom";

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
      <div className="max-w-7xl mx-auto px-6 py-16">
        <div className="text-center mb-16">
          <h1 className="text-5xl md:text-6xl font-bold text-gray-900 mb-6">
            Welcome to{" "}
            <span className="bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
              DebateTube
            </span>
          </h1>
          <p className="text-xl text-gray-600 mb-8 max-w-3xl mx-auto">
            The premier platform for debate practice, learning, and community building. 
            Join live rounds, watch expert analysis, and elevate your debate skills.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              to="/practice"
              className="inline-flex items-center px-8 py-4 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl hover:from-indigo-700 hover:to-purple-700 transition-all duration-200 shadow-lg hover:shadow-xl font-semibold text-lg"
            >
              Start Practicing
            </Link>
            <Link
              to="/learn"
              className="inline-flex items-center px-8 py-4 bg-white text-indigo-600 rounded-xl hover:bg-gray-50 transition-all duration-200 shadow-lg hover:shadow-xl font-semibold text-lg border-2 border-indigo-600"
            >
              Explore Premium
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-16">
          <div className="bg-white rounded-2xl shadow-xl p-8 border border-gray-200 text-center">
            <div className="w-16 h-16 bg-gradient-to-r from-blue-500 to-indigo-500 rounded-full mx-auto mb-6 flex items-center justify-center">
              <div className="w-8 h-8 text-white font-bold text-xl">🎯</div>
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-4">Live Practice Rounds</h3>
            <p className="text-gray-600">
              Join real-time debate practice sessions with competitors from around the world. 
              Experience authentic debate scenarios in a supportive environment.
            </p>
          </div>

          <div className="bg-white rounded-2xl shadow-xl p-8 border border-gray-200 text-center">
            <div className="w-16 h-16 bg-gradient-to-r from-green-500 to-emerald-500 rounded-full mx-auto mb-6 flex items-center justify-center">
              <div className="w-8 h-8 text-white font-bold text-xl">📚</div>
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-4">Expert Analysis</h3>
            <p className="text-gray-600">
              Access premium content from top debate coaches and competitors. 
              Learn advanced strategies, argumentation techniques, and debate theory.
            </p>
          </div>

          <div className="bg-white rounded-2xl shadow-xl p-8 border border-gray-200 text-center">
            <div className="w-16 h-16 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full mx-auto mb-6 flex items-center justify-center">
              <div className="w-8 h-8 text-white font-bold text-xl">🌍</div>
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-4">Global Community</h3>
            <p className="text-gray-600">
              Connect with debaters worldwide, share insights, and build lasting 
              relationships with fellow debate enthusiasts.
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-xl p-8 border border-gray-200 text-center">
          <h2 className="text-3xl font-bold text-gray-900 mb-6">Ready to Elevate Your Debate Game?</h2>
          <p className="text-lg text-gray-600 mb-8">
            Join thousands of debaters who are already improving their skills on DebateTube
          </p>
          <Link
            to="/login"
            className="inline-flex items-center px-8 py-4 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl hover:from-indigo-700 hover:to-purple-700 transition-all duration-200 shadow-lg hover:shadow-xl font-semibold text-lg"
          >
            Get Started Today
          </Link>
        </div>
      </div>
    </div>
  );
}