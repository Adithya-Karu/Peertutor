import { Link } from 'react-router-dom';
import { BookOpen, Users, Award } from 'lucide-react';

function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white">
      <div className="container mx-auto px-4 py-16">
        <div className="text-center max-w-3xl mx-auto">
          <div className="flex justify-center mb-6">
            <BookOpen size={64} className="text-blue-600" />
          </div>

          <h1 className="text-5xl font-bold text-gray-900 mb-6">
            Peer Tutoring Platform
          </h1>

          <p className="text-xl text-gray-600 mb-8">
            Learn from peers affordably. Connect with experienced student tutors
            who understand your learning needs.
          </p>

          <div className="flex gap-4 justify-center mb-16">
            <Link
              to="/signup"
              className="bg-blue-600 text-white px-8 py-4 rounded-lg text-lg font-bold hover:bg-blue-700 transition-colors shadow-lg"
            >
              Sign Up
            </Link>
            <Link
              to="/login"
              className="bg-white text-blue-600 border-2 border-blue-600 px-8 py-4 rounded-lg text-lg font-bold hover:bg-blue-50 transition-colors"
            >
              Log In
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-16">
            <div className="bg-white p-6 rounded-lg shadow-md">
              <Users size={40} className="text-blue-600 mx-auto mb-4" />
              <h3 className="text-xl font-bold text-gray-800 mb-2">Find Your Tutor</h3>
              <p className="text-gray-600">
                Browse through verified student tutors across various subjects
              </p>
            </div>

            <div className="bg-white p-6 rounded-lg shadow-md">
              <Award size={40} className="text-blue-600 mx-auto mb-4" />
              <h3 className="text-xl font-bold text-gray-800 mb-2">Quality Learning</h3>
              <p className="text-gray-600">
                Learn from peers who recently mastered the same topics
              </p>
            </div>

            <div className="bg-white p-6 rounded-lg shadow-md">
              <BookOpen size={40} className="text-blue-600 mx-auto mb-4" />
              <h3 className="text-xl font-bold text-gray-800 mb-2">Affordable Rates</h3>
              <p className="text-gray-600">
                Get quality education at student-friendly prices
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Home;
