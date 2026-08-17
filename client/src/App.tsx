/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import BottomNav from './components/BottomNav';
import LoginScreen from './screens/Login';
import FeedScreen from './screens/Feed';
import LibraryScreen from './screens/Library';
import CommunityScreen from './screens/Community';
import RoomsScreen from './screens/Rooms';
import MessagesScreen from './screens/Messages';
import ProfileScreen from './screens/Profile';

export default function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [activeTab, setActiveTab] = useState('feed');

  if (!isLoggedIn) {
    return <LoginScreen onLogin={() => setIsLoggedIn(true)} />;
  }

  // Mobile constraint wrapper for desktop viewing
  return (
    <div className="min-h-screen bg-[#000] flex justify-center">
      <div className="w-full max-w-md bg-[#0c0c0c] min-h-screen shadow-[0_0_80px_rgba(0,0,0,1)] border-x border-[#1a1a1a] relative overflow-x-hidden">
        
        {activeTab === 'feed' && <FeedScreen />}
        {activeTab === 'library' && <LibraryScreen />}
        {activeTab === 'community' && <CommunityScreen />}
        {activeTab === 'rooms' && <RoomsScreen />}
        {activeTab === 'chat' && <MessagesScreen />}
        {activeTab === 'profile' && <ProfileScreen />}

        <BottomNav activeTab={activeTab} setActiveTab={setActiveTab} />
      </div>
    </div>
  );
}

