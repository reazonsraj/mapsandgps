import { currentUser } from '@clerk/nextjs/server';
import prisma from '@/lib/prisma';
import { revalidatePath } from 'next/cache';

// Server action to update the user's profile
async function updateProfile(formData: FormData) {
  'use server';

  const user = await currentUser();
  if (!user) {
    return { error: 'You must be signed in to update your profile.' };
  }

  const visibility = formData.get('visibility') as string;
  const relationshipStatus = formData.get('relationshipStatus') as string;
  const bio = formData.get('bio') as string;

  try {
    await prisma.profile.upsert({
      where: { userId: user.id },
      update: {
        visibility: visibility as any, // Cast to any to avoid enum type issues here
        relationshipStatus,
        bio,
      },
      create: {
        userId: user.id,
        visibility: visibility as any,
        relationshipStatus,
        bio,
      },
    });
    revalidatePath('/profile');
    return { message: 'Profile updated successfully!' };
  } catch (error) {
    console.error(error);
    return { error: 'Failed to update profile.' };
  }
}

// The page component
export default async function ProfilePage() {
  const user = await currentUser();
  if (!user) {
    // This should not happen due to middleware, but it's a good safeguard
    return <div>You must be signed in to view this page.</div>;
  }

  const profile = await prisma.profile.findUnique({
    where: { userId: user.id },
  });

  return (
    <div className="container mx-auto p-8">
      <h1 className="text-3xl font-bold mb-6">Your Profile</h1>
      <form action={updateProfile} className="space-y-6 max-w-lg">
        <div>
          <label htmlFor="visibility" className="block text-sm font-medium text-gray-700">
            Profile Visibility
          </label>
          <select
            id="visibility"
            name="visibility"
            defaultValue={profile?.visibility ?? 'MEMBERS_ONLY'}
            className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md"
          >
            <option>PUBLIC</option>
            <option>MEMBERS_ONLY</option>
            <option>PRIVATE</option>
          </select>
        </div>

        <div>
          <label htmlFor="relationshipStatus" className="block text-sm font-medium text-gray-700">
            Relationship Status
          </label>
          <input
            type="text"
            id="relationshipStatus"
            name="relationshipStatus"
            defaultValue={profile?.relationshipStatus ?? ''}
            className="mt-1 block w-full shadow-sm sm:text-sm border-gray-300 rounded-md"
          />
        </div>

        <div>
          <label htmlFor="bio" className="block text-sm font-medium text-gray-700">
            Bio
          </label>
          <textarea
            id="bio"
            name="bio"
            rows={4}
            defaultValue={profile?.bio ?? ''}
            className="mt-1 block w-full shadow-sm sm:text-sm border-gray-300 rounded-md"
          />
        </div>

        <div>
          <button
            type="submit"
            className="inline-flex justify-center py-2 px-4 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
          >
            Save Profile
          </button>
        </div>
      </form>
    </div>
  );
}
