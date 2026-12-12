import React, { useState } from 'react';
import { useShopping } from '../context/ShoppingContext';
import {
  X,
  Users,
  Share2,
  Copy,
  Plus,
  MessageSquare,
  ShoppingBag,
  Sparkles,
  Smartphone,
  Globe,
  Check
} from 'lucide-react';

export const CollaborativeShoppingDrawer: React.FC = () => {
  const {
    isCollaborativeRoomOpen,
    setIsCollaborativeRoomOpen,
    roomCode,
    roomMembers,
    addMemberToRoom,
    cart,
    addToCart,
    products
  } = useShopping();

  const [newMemberName, setNewMemberName] = useState('');
  const [deviceType, setDeviceType] = useState<'Mobile App' | 'dowith.com.free (Web)'>('Mobile App');
  const [copied, setCopied] = useState(false);
  const [roomMessages, setRoomMessages] = useState<Array<{ sender: string; text: string; time: string }>>([
    { sender: 'Web Store Guest', text: 'Hey! Added the soundpro headphones from dowith.com.free', time: '10m ago' },
    { sender: 'You (Mobile App)', text: 'Awesome, looks great! I also added the mechanical keyboard.', time: '2m ago' }
  ]);
  const [chatInput, setChatInput] = useState('');

  if (!isCollaborativeRoomOpen) return null;

  const handleCopyCode = () => {
    navigator.clipboard.writeText(`https://dowith.com.free/join?code=${roomCode}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleAddMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMemberName.trim()) return;
    addMemberToRoom(newMemberName.trim(), deviceType);
    setRoomMessages((prev) => [
      ...prev,
      { sender: 'System', text: `${newMemberName.trim()} connected via ${deviceType}`, time: 'Just now' }
    ]);
    setNewMemberName('');
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    setRoomMessages((prev) => [
      ...prev,
      { sender: 'You (Mobile App)', text: chatInput.trim(), time: 'Just now' }
    ]);
    setChatInput('');
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 h-full shadow-2xl flex flex-col border-l border-slate-200 dark:border-slate-800 animate-in slide-in-from-right duration-300">
        
        {/* Header */}
        <div className="p-5 bg-slate-950 text-white flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-slate-800 flex items-center justify-center text-slate-200 border border-slate-700">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-sm tracking-tight text-white">Collaborative Room</h3>
                <span className="px-1.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-mono font-bold">
                  LIVE
                </span>
              </div>
              <p className="text-[11px] text-slate-400">Shop Together • Real-Time Shared Cart</p>
            </div>
          </div>
          <button
            onClick={() => setIsCollaborativeRoomOpen(false)}
            className="p-1.5 rounded-full text-white/70 hover:text-white hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Room Code & Invite Bar */}
        <div className="p-4 bg-indigo-50/80 dark:bg-indigo-950/30 border-b border-indigo-100 dark:border-indigo-900/60 flex items-center justify-between">
          <div>
            <span className="text-[10px] uppercase font-bold text-indigo-700 dark:text-indigo-400 block tracking-wider">
              Room Invite Code
            </span>
            <div className="font-mono font-bold text-slate-800 dark:text-slate-100 text-sm">
              #{roomCode}
            </div>
          </div>
          <button
            onClick={handleCopyCode}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-indigo-200 dark:border-indigo-800 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 text-xs font-semibold shadow-xs transition"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Link Copied!' : 'Copy Invite Link'}</span>
          </button>
        </div>

        {/* Content body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-5 text-xs text-slate-700 dark:text-slate-200">
          
          {/* Active Members */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="font-bold text-slate-800 dark:text-slate-200">
                Connected Shoppers ({roomMembers.length})
              </span>
              <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> Live Synced
              </span>
            </div>

            <div className="space-y-2">
              {roomMembers.map((member) => (
                <div
                  key={member.id}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="text-lg">{member.avatar}</span>
                    <div>
                      <div className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                        {member.name}
                        {member.role === 'host' && (
                          <span className="text-[9px] px-1.5 py-0.2 rounded bg-indigo-100 text-indigo-700 font-bold uppercase">Host</span>
                        )}
                      </div>
                      <div className="text-[10px] text-slate-500 flex items-center gap-1">
                        {member.device.includes('Web') ? (
                          <Globe className="w-3 h-3 text-cyan-600" />
                        ) : (
                          <Smartphone className="w-3 h-3 text-indigo-600" />
                        )}
                        <span>{member.device}</span>
                      </div>
                    </div>
                  </div>
                  <span className="w-2 h-2 rounded-full bg-emerald-500" title="Online" />
                </div>
              ))}
            </div>

            {/* Quick Add Friend form */}
            <form onSubmit={handleAddMember} className="mt-3 flex gap-2">
              <input
                type="text"
                value={newMemberName}
                onChange={(e) => setNewMemberName(e.target.value)}
                placeholder="Simulate friend joining (e.g. David)..."
                className="flex-1 px-3 py-1.5 text-xs bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg outline-none"
              />
              <button
                type="submit"
                className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-semibold flex items-center gap-1"
              >
                <Plus className="w-3 h-3" /> Join
              </button>
            </form>
          </div>

          {/* Shared Cart Live Summary */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="font-bold text-slate-800 dark:text-slate-200">
                Shared Cart Items ({cart.length})
              </span>
              <span className="text-[10px] text-indigo-600 font-semibold">Shared Split Total</span>
            </div>

            {cart.length === 0 ? (
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 text-center text-slate-500">
                Cart is empty. Anyone can add items from dowith.com.free or mobile app!
              </div>
            ) : (
              <div className="space-y-2">
                {cart.map((item) => (
                  <div key={item.product.id} className="p-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center gap-2.5 shadow-xs">
                    <img src={item.product.image} alt={item.product.name} className="w-10 h-10 rounded-lg object-cover" />
                    <div className="flex-1 min-w-0">
                      <h4 className="font-bold text-xs truncate">{item.product.name}</h4>
                      <div className="flex items-center gap-2 text-[10px] text-slate-500">
                        <span>${item.product.price.toFixed(2)} × {item.quantity}</span>
                        <span>•</span>
                        <span className="text-indigo-600 dark:text-indigo-400 font-medium">{item.addedBy || 'Synced'}</span>
                      </div>
                    </div>
                    <div className="text-right font-bold text-xs">
                      ${(item.product.price * item.quantity).toFixed(2)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Real-time Room Chat */}
          <div>
            <span className="font-bold text-slate-800 dark:text-slate-200 mb-2 block">
              Live Shopping Chat & Suggestions
            </span>
            <div className="bg-slate-50 dark:bg-slate-800/50 p-3 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2 max-h-36 overflow-y-auto">
              {roomMessages.map((msg, i) => (
                <div key={i} className="text-[11px]">
                  <span className="font-bold text-indigo-600 dark:text-indigo-400">{msg.sender}: </span>
                  <span className="text-slate-700 dark:text-slate-300">{msg.text}</span>
                  <span className="text-[9px] text-slate-400 ml-1.5">{msg.time}</span>
                </div>
              ))}
            </div>

            <form onSubmit={handleSendMessage} className="mt-2 flex gap-2">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Suggest item or comment..."
                className="flex-1 px-3 py-1.5 text-xs bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg outline-none"
              />
              <button
                type="submit"
                className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-semibold"
              >
                Send
              </button>
            </form>
          </div>

        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 flex items-center justify-between text-xs">
          <span className="text-slate-500">Split estimate (3 shoppers):</span>
          <span className="font-bold text-indigo-600 text-sm">
            ${(cart.reduce((s, i) => s + i.product.price * i.quantity, 0) / Math.max(1, roomMembers.length)).toFixed(2)} each
          </span>
        </div>

      </div>
    </div>
  );
};
