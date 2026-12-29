import { useState, useEffect } from 'react';
import { Heart, Plus, X, Send, Image as ImageIcon } from 'lucide-react';
import { useLang } from '@/i18n/LanguageContext';
import { initialCommunityPosts } from '@/data/services';
import { Modal } from '@/components/site/Modal';
import type { CommunityPost } from '@/types';
import { formatDateHe } from "@/lib/format";

const STORAGE_KEY = 'petboutique-community-posts';

export function CommunityPage() {
  const { t, lang } = useLang();
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [likedPosts, setLikedPosts] = useState<Set<string>>(new Set());
  const [showSuccess, setShowSuccess] = useState(false);

  // Form state
  const [petName, setPetName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [petType, setPetType] = useState('');
  const [storyTitle, setStoryTitle] = useState('');
  const [storyText, setStoryText] = useState('');
  const [imageUrl, setImageUrl] = useState('');

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        setPosts([...parsed, ...initialCommunityPosts]);
        return;
      } catch {}
    }
    setPosts(initialCommunityPosts);
  }, []);

  const handleSubmit = () => {
    if (!petName || !ownerName || !storyTitle || !storyText) return;

    const newPost: CommunityPost = {
      id: `cp-${Date.now()}`,
      petName,
      ownerName,
      petType: petType || 'Pet',
      title: storyTitle,
      story: storyText,
      image: imageUrl || 'https://images.pexels.com/photos/4587968/pexels-photo-4587968.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
      likes: 0,
      date: new Date().toISOString().split('T')[0],
    };

    const stored = localStorage.getItem(STORAGE_KEY);
    const userPosts = stored ? JSON.parse(stored) : [];
    localStorage.setItem(STORAGE_KEY, JSON.stringify([newPost, ...userPosts]));

    setPosts((prev) => [newPost, ...prev]);
    setShowForm(false);
    setShowSuccess(true);
    setTimeout(() => setShowSuccess(false), 3000);

    setPetName(''); setOwnerName(''); setPetType(''); setStoryTitle(''); setStoryText(''); setImageUrl('');
  };

  const toggleLike = (postId: string) => {
    setLikedPosts((prev) => {
      const next = new Set(prev);
      if (next.has(postId)) {
        next.delete(postId);
        setPosts((p) => p.map((post) => post.id === postId ? { ...post, likes: post.likes - 1 } : post));
      } else {
        next.add(postId);
        setPosts((p) => p.map((post) => post.id === postId ? { ...post, likes: post.likes + 1 } : post));
      }
      return next;
    });
  };

  return (
    <div className="pt-20 lg:pt-24 animate-fade-in">
      {/* Hero */}
      <div className="bg-gradient-to-b from-terra-600 to-terra-800 py-16 relative overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <img src="https://images.pexels.com/photos/4444943/pexels-photo-4444943.jpeg?auto=compress&cs=tinysrgb&h=650&w=940" alt="" className="w-full h-full object-cover" />
        </div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="font-display text-4xl md:text-5xl font-700 text-cream-50">{t.community.title}</h1>
          <p className="text-cream-200 mt-3">{t.community.subtitle}</p>
          <button onClick={() => setShowForm(true)} className="btn-accent mt-6 bg-white text-terra-600 hover:bg-cream-50">
            <Plus size={18} /> {t.community.shareStory}
          </button>
        </div>
      </div>

      {/* Success toast */}
      {showSuccess && (
        <div className="fixed top-24 inset-x-0 mx-auto w-fit z-50 glass-card rounded-full px-6 py-3 animate-fade-in-down">
          <p className="text-sm font-semibold text-forest-700">{t.community.submitSuccess}</p>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <h2 className="font-display text-xl font-semibold text-forest-800 mb-6">{t.community.recentShares}</h2>

        {/* Masonry-like grid */}
        <div className="columns-1 sm:columns-2 lg:columns-3 gap-6 space-y-6">
          {posts.map((post, i) => (
            <div
              key={post.id}
              className="break-inside-avoid glass-card rounded-2xl overflow-hidden card-hover animate-fade-in-up"
              style={{ animationDelay: `${i * 0.05}s` }}
            >
              {post.image && (
                <div className="relative overflow-hidden">
                  <img src={post.image} alt={post.petName} loading="lazy" className="w-full object-cover transition-transform duration-500 hover:scale-105" />
                  <div className="absolute top-3 end-3 tag-pill bg-forest-950/70 text-cream-100 backdrop-blur-sm">
                    {post.petType}
                  </div>
                </div>
              )}
              <div className="p-5">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-forest-400 to-forest-600 flex items-center justify-center font-bold text-cream-50">
                    {post.ownerName.charAt(0)}
                  </div>
                  <div>
                    <p className="font-semibold text-forest-800 text-sm">{post.ownerName}</p>
                    <p className="text-xs text-forest-400">{formatDateHe(post.date)}</p>
                  </div>
                </div>
                <h3 className="font-display text-base font-semibold text-forest-800 mb-1">{post.title}</h3>
                <p className="text-sm text-forest-600 leading-relaxed">{post.story}</p>
                <div className="mt-3 flex items-center justify-between">
                  <span className="text-sm font-semibold text-forest-700">{post.petName}</span>
                  <button
                    onClick={() => toggleLike(post.id)}
                    className={`flex items-center gap-1.5 text-sm transition-colors ${
                      likedPosts.has(post.id) ? 'text-terra-500' : 'text-forest-400 hover:text-terra-500'
                    }`}
                  >
                    <Heart size={16} fill={likedPosts.has(post.id) ? 'currentColor' : 'none'} />
                    {post.likes} {t.community.likes}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Submit modal */}
      <Modal open={showForm} onClose={() => setShowForm(false)} title={t.community.submitStory} size="lg">
        <div className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-semibold text-forest-700 block mb-1">{t.community.petName}</label>
              <input type="text" value={petName} onChange={(e) => setPetName(e.target.value)} className="input-field" />
            </div>
            <div>
              <label className="text-sm font-semibold text-forest-700 block mb-1">{t.community.ownerName}</label>
              <input type="text" value={ownerName} onChange={(e) => setOwnerName(e.target.value)} className="input-field" />
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-semibold text-forest-700 block mb-1">{t.community.petType}</label>
              <select value={petType} onChange={(e) => setPetType(e.target.value)} className="input-field">
                <option value="">—</option>
                <option value="Dog">{t.community.petTypeDog}</option>
                <option value="Cat">{t.community.petTypeCat}</option>
                <option value="Rodent">{t.community.petTypeRodent}</option>
                <option value="Fish">{t.community.petTypeFish}</option>
                <option value="Bird">{t.community.petTypeBird}</option>
              </select>
            </div>
            <div>
              <label className="text-sm font-semibold text-forest-700 block mb-1">{t.community.imageUrl}</label>
              <div className="relative">
                <ImageIcon className="absolute top-1/2 -translate-y-1/2 start-3 text-forest-400" size={16} />
                <input type="url" value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} className="input-field ps-10" placeholder="https://..." />
              </div>
            </div>
          </div>
          <div>
            <label className="text-sm font-semibold text-forest-700 block mb-1">{t.community.storyTitle}</label>
            <input type="text" value={storyTitle} onChange={(e) => setStoryTitle(e.target.value)} className="input-field" />
          </div>
          <div>
            <label className="text-sm font-semibold text-forest-700 block mb-1">{t.community.storyText}</label>
            <textarea value={storyText} onChange={(e) => setStoryText(e.target.value)} rows={4} className="input-field resize-none" />
          </div>
          <div className="flex gap-3 justify-end">
            <button onClick={() => setShowForm(false)} className="btn-ghost">{t.community.cancel}</button>
            <button onClick={handleSubmit} className="btn-primary">
              <Send size={16} /> {t.community.submit}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
