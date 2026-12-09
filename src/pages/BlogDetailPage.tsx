
import { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Eye, User, Calendar, Tag, Share2 } from 'lucide-react';
import { useFirestore } from '../hooks/useFirestore';
import { usePageMeta } from '../hooks/usePageMeta';
import { BlogPost } from '../types';
import { MagicalParticles } from '../components/MagicalParticles';
import { db } from '../firebase';
import { doc, updateDoc, increment } from 'firebase/firestore';
import { CommentSection } from '../components/CommentSection';
import { ShareButtons } from '../components/ShareButtons';
import { Loading, LoadError } from '../components/PageStatus';
import { byNewest, optimizedImage, imageFallback } from '../lib/content';

export function BlogDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { getSingle, items: allPosts } = useFirestore<BlogPost>('blogs');
  const [post, setPost] = useState<BlogPost | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'notfound' | 'error'>('loading');
  const countedViewFor = useRef<string | null>(null);
  usePageMeta(post?.title, post?.content);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    setStatus('loading');
    getSingle(id)
      .then((data) => {
        if (cancelled) return;
        setPost(data);
        setStatus(data ? 'ready' : 'notfound');
      })
      .catch((err) => {
        console.error('Error loading article:', err);
        if (!cancelled) setStatus('error');
      });
    return () => { cancelled = true; };
  }, [id, getSingle]);

  // Count one view per article opened
  const postId = post?.id;
  useEffect(() => {
    if (!postId || countedViewFor.current === postId) return;
    countedViewFor.current = postId;
    updateDoc(doc(db, 'blogs', postId), { views: increment(1) })
      .then(() => {
        // Show the +1 immediately
        setPost(prev => prev && prev.id === postId ? { ...prev, views: (prev.views || 0) + 1 } : prev);
      })
      .catch((error) => console.error('Error incrementing view:', error));
  }, [postId]);

  if (status === 'loading') return <div className="min-h-screen pt-20"><Loading label="Loading article..." /></div>;
  if (status === 'error') return <div className="min-h-screen pt-20"><LoadError message="Could not load this article right now." /></div>;
  if (status === 'notfound' || !post) {
    return (
      <div className="min-h-screen pt-32 text-center">
        <p className="text-slate-300 text-lg mb-6">This article has vanished — it may have been removed.</p>
        <button onClick={() => navigate('/blog')} className="text-gold hover:text-white">Back to Blog</button>
      </div>
    );
  }

  const relatedPosts = allPosts
    .filter(p => p.id !== post.id && p.category === post.category)
    .sort(byNewest)
    .slice(0, 2);

  return (
    <div className="min-h-screen pt-20 pb-12 px-4 relative bg-slate-900">
      <MagicalParticles />
      <div className="max-w-4xl mx-auto relative z-10">
        <button 
          onClick={() => navigate('/blog')} 
          className="flex items-center text-gold hover:text-white transition-colors mb-8"
        >
          <ArrowLeft className="h-5 w-5 mr-2" />
          Back to Blog
        </button>

        <motion.article 
          initial={{ opacity: 0, y: 20 }} 
          animate={{ opacity: 1, y: 0 }} 
          className="bg-slate-800/50 backdrop-blur-sm rounded-2xl overflow-hidden border border-slate-700"
        >
          {post.imageUrl && (
            <div className="h-96 overflow-hidden">
              <img
                src={optimizedImage(post.imageUrl, 1000)}
                onError={imageFallback(post.imageUrl)}
                alt={post.title}
                className="w-full h-full object-cover"
              />
            </div>
          )}

          <div className="p-8 md:p-12">
            <div className="flex items-center gap-4 text-sm text-slate-400 mb-6">
              <span className="flex items-center">
                <User className="h-4 w-4 mr-1 text-gold" />
                {post.author}
              </span>
              <span className="flex items-center">
                <Calendar className="h-4 w-4 mr-1" />
                {post.date}
              </span>
              <span className="flex items-center">
                <Eye className="h-4 w-4 mr-1" />
                {post.views || 0} reads
              </span>
              <span className="flex items-center">
                <Tag className="h-4 w-4 mr-1 text-gold" />
                {post.category}
              </span>
            </div>

            <h1 className="text-4xl md:text-5xl font-bold text-white mb-8 font-cinzel leading-tight">
              {post.title}
            </h1>

            <div className="prose prose-invert max-w-none">
              <p className="text-slate-300 text-lg leading-relaxed whitespace-pre-wrap">
                {post.content}
              </p>
            </div>

            <div className="mt-12 pt-8 border-t border-slate-700 flex justify-between items-center">
              <div className="text-sm text-slate-500">
                Published on {post.date}
              </div>
              <button className="flex items-center space-x-2 text-gold hover:text-white transition-colors">
                <Share2 className="h-5 w-5" />
                <span>Share Article</span>
              </button>
            </div>
          </div>
        </motion.article>

        {relatedPosts.length > 0 && (
          <div className="mt-16">
            <h2 className="text-3xl font-bold text-white mb-8 font-cinzel">
              More Articles
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {relatedPosts.map(related => (
                <button 
                  key={related.id} 
                  onClick={() => navigate(`/blog/${related.id}`)} 
                  className="group bg-slate-800/30 rounded-xl overflow-hidden border border-slate-700 hover:border-gold/50 transition-all text-left"
                >
                  {related.imageUrl && (
                    <div className="h-48 overflow-hidden">
                      <img
                        src={optimizedImage(related.imageUrl, 600)}
                        onError={imageFallback(related.imageUrl)}
                        alt={related.title}
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                      />
                    </div>
                  )}
                  <div className="p-6">
                    <span className="text-xs text-gold font-medium uppercase tracking-wider">
                      {related.category}
                    </span>
                    <h3 className="text-xl font-bold text-white mt-2 mb-3 group-hover:text-gold transition-colors">
                      {related.title}
                    </h3>
                    <p className="text-slate-400 text-sm line-clamp-3">
                      {related.content}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
      <CommentSection parentId={post.id} parentType="blog" />
      <ShareButtons 
        url={window.location.href} 
        title={post.title + ' - HP Fan Club LK'} 
      />
    </div>
  );
}