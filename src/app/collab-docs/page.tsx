/**
 * Collaborative Documents List Page
 */
'use client';

import { useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import CollaborativeDocumentsList from '@/components/collaborative/CollaborativeDocumentsList';

export default function CollaborativeDocumentsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, isLoading: authLoading } = useAuth();
  const spaceId = searchParams.get('spaceId') || '';

  useEffect(() => {
    // Wait for authentication to complete
    if (authLoading) {
      return;
    }
    
    // Only redirect if auth is done and still no user
    if (!user) {
      router.push('/login');
    }
  }, [user, authLoading, router]);

  // Show loading while auth is initializing
  if (authLoading) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Authenticating...</p>
        </div>
      </div>
    );
  }

  // Redirect if no user after auth is complete
  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <button
            onClick={() => router.back()}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-900 transition mb-4"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back
          </button>
          <h1 className="text-3xl font-bold text-gray-900">Collaborative Documents</h1>
          <p className="text-gray-600 mt-2">
            Create and collaborate on documents in real-time with your team
          </p>
        </div>

        {/* Documents List */}
        <CollaborativeDocumentsList spaceId={spaceId} />
      </div>
    </div>
  );
}
