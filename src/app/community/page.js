'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft, ArrowUpRight, Camera, CheckCircle2, Clock, Flag, Heart,
  Image as ImageIcon, ImagePlus, Leaf, Loader2, MapPin, MessageCircle,
  PenLine, Plus, Quote, RefreshCw, ScanLine, Send, Share2, ShieldCheck,
  Sparkles, Trash2, Users, X, CalendarDays, CalendarCheck, CalendarClock, CalendarPlus, ClipboardList, HandHeart, UserPlus,
} from 'lucide-react';
import { isImageFile, fetchProfileAvatars } from '../../utils/avatar';
import ProfileAvatar from '../../components/ProfileAvatar';
import { createAppSupabaseClient } from '../../utils/supabaseClient';
import {
  COMMUNITY_POST_MARKER,
  deleteCommunityImageByUrl,
  getCommunityCaption,
  isCommunityPost,
  prepareCommunityImage,
  uploadCommunityImage,
} from '../../utils/community';
import useRealtimeRefresh from '../../hooks/useRealtimeRefresh';

const FILTERS = [
  { id: 'all', label: 'All posts' },
  { id: 'sightings', label: 'Sightings' },
  { id: 'stories', label: 'Stories' },
];

function timeAgo(dateString) {
  if (!dateString) return 'Just now';
  const seconds = Math.max(
    0,
    Math.floor((Date.now() - new Date(dateString).getTime()) / 1000)
  );

  if (seconds < 60) return 'Just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`;
  return new Date(dateString).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}

function formatPost(sighting, currentUser, profileMap = new Map()) {
  const communityPost = isCommunityPost(sighting);
  const likes = sighting.post_likes || [];
  const comments = sighting.post_comments || [];
  const isOwn = currentUser?.id === sighting.user_id;
  const ownerProfile = profileMap.get(sighting.user_id);

  return {
    id: sighting.sighting_id || sighting.id,
    sightingId: sighting.sighting_id || sighting.id,
    owner_id: sighting.user_id,
    user: sighting.user_name || ownerProfile?.fullName || 'Bio Explorer',
    avatarUrl:
      ownerProfile?.avatarUrl ||
      (isOwn ? currentUser?.user_metadata?.avatar_url : null) ||
      null,
    avatarEmoji:
      ownerProfile?.avatarEmoji ||
      (isOwn ? currentUser?.user_metadata?.avatar_emoji : null) ||
      null,
    location: sighting.location || 'Mindoro, Philippines',
    image: sighting.image_url,
    common_name: sighting.common_name,
    scientific_name: sighting.scientific_name,
    danger: sighting.danger_level,
    caption: getCommunityCaption(sighting),
    isCommunityPost: communityPost,
    isOwn,
    likes: likes.length,
    isLiked: currentUser
      ? likes.some((like) => like.user_id === currentUser.id)
      : false,
    comments: comments
      .slice()
      .sort((a, b) => new Date(a.created_at) - new Date(b.created_at))
      .map((comment) => {
        const commentIsOwn = currentUser?.id === comment.user_id;
        const commentProfile = profileMap.get(comment.user_id);

        return {
          ...comment,
          avatarUrl:
            commentProfile?.avatarUrl ||
            (commentIsOwn ? currentUser?.user_metadata?.avatar_url : null) ||
            null,
          avatarEmoji:
            commentProfile?.avatarEmoji ||
            (commentIsOwn ? currentUser?.user_metadata?.avatar_emoji : null) ||
            null,
        };
      }),
    showComments: false,
    newCommentText: '',
    created_at: sighting.created_at,
    time: timeAgo(sighting.created_at),
  };
}

export default function CommunityPage() {
  const router = useRouter();
  const [supabase] = useState(() => createAppSupabaseClient());

  const [posts, setPosts] = useState([]);
  const [myPendingPosts, setMyPendingPosts] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [feedError, setFeedError] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');

  const [isComposerOpen, setIsComposerOpen] = useState(false);
  const [postText, setPostText] = useState('');
  const [postLocation, setPostLocation] = useState('Mindoro, Philippines');
  const [postImageFile, setPostImageFile] = useState(null);
  const [postImagePreview, setPostImagePreview] = useState(null);
  const [postError, setPostError] = useState('');
  const [posting, setPosting] = useState(false);
  const [postSuccess, setPostSuccess] = useState(false);

  const [events, setEvents] = useState([]);
  const [eventsError, setEventsError] = useState('');
  const [expandedEventId, setExpandedEventId] = useState(null);
  const [joiningEventId, setJoiningEventId] = useState(null);

  const [isEventComposerOpen, setIsEventComposerOpen] = useState(false);
  const [eventTitle, setEventTitle] = useState('');
  const [eventCategory, setEventCategory] = useState('Cleanup');
  const [eventLocation, setEventLocation] = useState('');
  const [eventStart, setEventStart] = useState('');
  const [eventEnd, setEventEnd] = useState('');
  const [eventCapacity, setEventCapacity] = useState('');
  const [eventDescription, setEventDescription] = useState('');
  const [eventError, setEventError] = useState('');
  const [eventSaving, setEventSaving] = useState(false);
  const [eventSuccess, setEventSuccess] = useState(false);

  const [reportingCommentId, setReportingCommentId] = useState(null);
  const [reportReason, setReportReason] = useState('');
  const [isSubmittingReport, setIsSubmittingReport] = useState(false);

  const loadEvents = async (loadUserId = currentUser?.id) => {
    setEventsError('');

    const { data, error } = await supabase
      .from('community_events')
      .select(
        `
        *,
        event_volunteers (
          id,
          user_id,
          volunteer_name,
          created_at
        )
      `
      )
      .order('event_start', { ascending: true });

    if (error) {
      console.error('Events load error:', error);
      if (!error.message?.includes('community_events')) {
        setEventsError('Events are not ready yet. Ask an admin to run supabase/community_events.sql.');
      } else {
        setEventsError('Could not load community events yet.');
      }
      setEvents([]);
      return;
    }

    const userId = loadUserId ?? currentUser?.id;
    setEvents(
      (data || []).map((event) => {
        const volunteers = event.event_volunteers || [];
        const joined = userId
          ? volunteers.some((volunteer) => volunteer.user_id === userId)
          : false;
        const capacity = event.capacity ?? null;
        const isFull = capacity !== null && volunteers.length >= capacity;

        return {
          ...event,
          volunteers,
          volunteerCount: volunteers.length,
          capacity,
          isFull,
          joined,
          isPast: new Date(event.event_start).getTime() < Date.now(),
          isOrganizer: event.organizer_id === userId,
        };
      })
    );
  };

  const loadFeed = async (showLoader = true) => {
    if (showLoader) setLoading(true);
    setFeedError('');

    const {
      data: { user },
    } = await supabase.auth.getUser();
    setCurrentUser(user);
    await loadEvents(user?.id);

    const { data, error } = await supabase
      .from('sightings')
      .select(
        `
        *,
        post_likes ( user_id ),
        post_comments ( id, user_id, user_name, content, created_at )
      `
      )
      .eq('status', 'Verified')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Community feed error:', error);
      setFeedError(error.message || 'Could not load the community feed.');
      if (showLoader) setLoading(false);
      return;
    }

    const feedRows = data || [];
    const feedUserIds = new Set();
    feedRows.forEach((sighting) => {
      if (sighting.user_id) feedUserIds.add(sighting.user_id);
      (sighting.post_comments || []).forEach((comment) => {
        if (comment.user_id) feedUserIds.add(comment.user_id);
      });
    });
    const profileMap = await fetchProfileAvatars(supabase, [...feedUserIds]);
    setPosts(feedRows.map((sighting) => formatPost(sighting, user, profileMap)));

    if (user) {
      const { data: pending } = await supabase
        .from('sightings')
        .select('*')
        .eq('user_id', user.id)
        .eq('status', 'Pending')
        .eq('species_name', COMMUNITY_POST_MARKER)
        .order('created_at', { ascending: false });

      setMyPendingPosts(pending || []);
    } else {
      setMyPendingPosts([]);
    }

    setLoading(false);
  };

  useRealtimeRefresh({
    supabase,
    channelName: 'community-feed-live',
    tables: ['sightings', 'post_likes', 'post_comments', 'community_events', 'event_volunteers'],
    onChange: () => {
      loadFeed(false);
      loadEvents();
    },
  });

  useEffect(() => {
    loadFeed();
  }, [supabase]);

  useEffect(() => {
    return () => {
      if (postImagePreview?.startsWith('blob:')) {
        URL.revokeObjectURL(postImagePreview);
      }
    };
  }, [postImagePreview]);

  useEffect(() => {
    loadEvents(currentUser?.id);
  }, [currentUser?.id]);

  useEffect(() => {
    // Notification links use /community#post-<id>. The feed loads async, so
    // wait until posts render before scrolling to the referenced card.
    if (loading || !window.location.hash) return;
    const target = document.querySelector(window.location.hash);
    if (target) {
      const timer = setTimeout(
        () => target.scrollIntoView({ behavior: 'smooth', block: 'start' }),
        150
      );
      return () => clearTimeout(timer);
    }
  }, [loading]);

  const openEventComposer = () => {
    if (!currentUser) {
      router.push('/login');
      return;
    }

    if (currentUser.user_metadata?.role !== 'admin') {
      alert('Only admins can post community events.');
      return;
    }

    setEventError('');
    setIsEventComposerOpen(true);
  };

  const closeEventComposer = () => {
    if (eventSaving) return;
    setIsEventComposerOpen(false);
    setEventError('');
  };

  const submitEvent = async () => {
    if (!currentUser) {
      router.push('/login');
      return;
    }

    if (currentUser.user_metadata?.role !== 'admin') {
      setEventError('Only admins can post community events.');
      return;
    }

    const title = eventTitle.trim();
    const description = eventDescription.trim();
    const location = eventLocation.trim();
    const startTime = eventStart ? new Date(eventStart) : null;
    const endTime = eventEnd ? new Date(eventEnd) : null;
    const capacity = eventCapacity ? Number(eventCapacity) : null;

    if (title.length < 3) {
      setEventError('Give your event a clear title (at least 3 characters).');
      return;
    }
    if (description.length > 2000) {
      setEventError('Keep the description under 2,000 characters.');
      return;
    }
    if (!startTime || Number.isNaN(startTime.getTime())) {
      setEventError('Choose a valid start date and time.');
      return;
    }
    if (endTime && (Number.isNaN(endTime.getTime()) || endTime < startTime)) {
      setEventError('The end time must be after the start time.');
      return;
    }
    if (capacity !== null && (!Number.isInteger(capacity) || capacity < 1)) {
      setEventError('Volunteer capacity must be a whole number of at least 1.');
      return;
    }

    setEventSaving(true);
    setEventError('');

    try {
      const { error } = await supabase.from('community_events').insert([
        {
          organizer_id: currentUser.id,
          organizer_name:
            currentUser.user_metadata?.full_name || 'BioSight Admin',
          title,
          description: description || null,
          category: eventCategory,
          location: location || null,
          event_start: startTime.toISOString(),
          event_end: endTime ? endTime.toISOString() : null,
          capacity,
        },
      ]);

      if (error) throw error;

      setEventSuccess(true);
      setEventTitle('');
      setEventCategory('Cleanup');
      setEventLocation('');
      setEventStart('');
      setEventEnd('');
      setEventCapacity('');
      setEventDescription('');
      setIsEventComposerOpen(false);
      await loadEvents(currentUser.id);
    } catch (error) {
      console.error('Event creation failed:', error);
      setEventError(error.message || 'Could not create this event. Please try again.');
    } finally {
      setEventSaving(false);
    }
  };

  const toggleVolunteer = async (event) => {
    if (!currentUser) {
      router.push('/login');
      return;
    }

    if (joiningEventId) return;

    setJoiningEventId(event.id);

    try {
      if (event.joined) {
        const { error } = await supabase
          .from('event_volunteers')
          .delete()
          .match({ event_id: event.id, user_id: currentUser.id });
        if (error) throw error;
      } else {
        const { error } = await supabase.from('event_volunteers').insert([
          {
            event_id: event.id,
            user_id: currentUser.id,
            volunteer_name:
              currentUser.user_metadata?.full_name || 'Bio Explorer',
          },
        ]);
        if (error) throw error;

        await supabase.from('notifications').insert({
          user_id: event.organizer_id,
          actor_name:
            currentUser.user_metadata?.full_name || 'Bio Explorer',
          type: 'event_volunteer',
          message: `joined "${event.title}"`,
          post_id: null,
        });
      }

      await loadEvents(currentUser.id);
    } catch (error) {
      console.error('Volunteer toggle failed:', error);
      alert(error.message || 'Could not update your volunteer status.');
    } finally {
      setJoiningEventId(null);
    }
  };
  const openComposer = () => {
    if (!currentUser) {
      router.push('/login');
      return;
    }

    setPostError('');
    setIsComposerOpen(true);
  };

  const closeComposer = () => {
    if (posting) return;
    setIsComposerOpen(false);
    setPostError('');
  };

  const handlePostImageChange = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!isImageFile(file)) {
      setPostError('Please choose an image file.');
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setPostError('That photo is too large. Please choose one under 15 MB.');
      return;
    }

    setPostError('');
    setPostImageFile(file);
    setPostImagePreview(URL.createObjectURL(file));
  };

  const clearPostImage = () => {
    setPostImageFile(null);
    setPostImagePreview(null);
  };

  const submitPost = async () => {
    if (!currentUser) {
      router.push('/login');
      return;
    }

    const text = postText.trim();
    if (!text && !postImageFile) {
      setPostError('Write something or add a photo before submitting.');
      return;
    }
    if (text.length > 1000) {
      setPostError('Keep your post under 1,000 characters.');
      return;
    }

    setPosting(true);
    setPostError('');
    let uploadedImageUrl = null;

    try {
      if (postImageFile) {
        const preparedImage = await prepareCommunityImage(postImageFile);
        uploadedImageUrl = await uploadCommunityImage(
          supabase,
          currentUser.id,
          preparedImage
        );
      }

      // Fill the scan-oriented columns with neutral values so the insert also
      // works if the sightings table has NOT NULL constraints. Community views
      // identify this row by COMMUNITY_POST_MARKER and ignore scan metadata.
      const payload = {
        user_id: currentUser.id,
        user_name: currentUser.user_metadata?.full_name || 'Bio Explorer',
        common_name: COMMUNITY_POST_MARKER,
        species_name: COMMUNITY_POST_MARKER,
        scientific_name: 'N/A',
        local_name: 'N/A',
        fun_fact_tagalog: 'N/A',
        conservation_status: 'Not Applicable',
        danger_level: 'Safe',
        danger_status: 'Safe',
        confidence: 0,
        description: text || '',
        image_url: uploadedImageUrl || '',
        status: 'Pending',
        location: postLocation.trim() || 'Mindoro, Philippines',
        created_at: new Date().toISOString(),
      };

      const { error } = await supabase.from('sightings').insert([payload]);
      if (error) throw error;

      setMyPendingPosts((current) => [
        { ...payload, sighting_id: `pending-${Date.now()}` },
        ...current,
      ]);
      setPostSuccess(true);
      setPostText('');
      setPostLocation('Mindoro, Philippines');
      setPostImageFile(null);
      setPostImagePreview(null);
      setIsComposerOpen(false);
    } catch (error) {
      if (uploadedImageUrl) {
        await deleteCommunityImageByUrl(supabase, uploadedImageUrl).catch(() => {});
      }
      console.error('Community post failed:', error);
      setPostError(error.message || 'Could not submit your post. Please try again.');
    } finally {
      setPosting(false);
    }
  };

  const toggleLike = async (post, currentlyLiked) => {
    if (!currentUser) return alert('You must be logged in to like posts.');

    setPosts((current) =>
      current.map((item) =>
        item.id === post.id
          ? {
              ...item,
              isLiked: !currentlyLiked,
              likes: currentlyLiked ? item.likes - 1 : item.likes + 1,
            }
          : item
      )
    );

    if (currentlyLiked) {
      await supabase
        .from('post_likes')
        .delete()
        .match({ post_id: post.id, user_id: currentUser.id });
    } else {
      await supabase
        .from('post_likes')
        .insert({ post_id: post.id, user_id: currentUser.id });

      if (post.owner_id && post.owner_id !== currentUser.id) {
        await supabase.from('notifications').insert({
          user_id: post.owner_id,
          actor_name: currentUser.user_metadata?.full_name || 'Bio Explorer',
          type: 'like',
          message: post.isCommunityPost
            ? 'liked your community post'
            : `liked your post about a ${post.common_name}`,
          post_id: post.id,
        });
      }
    }
  };

  const toggleCommentSection = (postId) => {
    setPosts((current) =>
      current.map((post) =>
        post.id === postId
          ? { ...post, showComments: !post.showComments }
          : post
      )
    );
  };

  const handleCommentChange = (postId, text) => {
    setPosts((current) =>
      current.map((post) =>
        post.id === postId ? { ...post, newCommentText: text } : post
      )
    );
  };

  const submitComment = async (post, text) => {
    if (!currentUser) return alert('You must be logged in to comment.');
    if (!text.trim()) return;

    const userName = currentUser.user_metadata?.full_name || 'Bio Explorer';

    const { data, error } = await supabase
      .from('post_comments')
      .insert({
        post_id: post.id,
        user_id: currentUser.id,
        user_name: userName,
        content: text.trim(),
      })
      .select()
      .single();

    if (error) {
      alert('Could not post your comment. Please try again.');
      return;
    }

    if (data) {
      const ownAvatarUrl = currentUser.user_metadata?.avatar_url || null;
      const ownAvatarEmoji = currentUser.user_metadata?.avatar_emoji || null;

      setPosts((current) =>
        current.map((item) =>
          item.id === post.id
            ? {
                ...item,
                comments: [
                  ...item.comments,
                  {
                    ...data,
                    avatarUrl: ownAvatarUrl,
                    avatarEmoji: ownAvatarEmoji,
                  },
                ],
                newCommentText: '',
              }
            : item
        )
      );

      if (post.owner_id && post.owner_id !== currentUser.id) {
        await supabase.from('notifications').insert({
          user_id: post.owner_id,
          actor_name: userName,
          type: 'comment',
          message: post.isCommunityPost
            ? 'commented on your community post'
            : `commented: "${text.trim()}"`,
          post_id: post.id,
        });
      }
    }
  };

  const submitReport = async () => {
    if (!reportReason) return alert('Please select a reason.');
    setIsSubmittingReport(true);

    const { error } = await supabase.from('reported_comments').insert({
      comment_id: reportingCommentId,
      reporter_id: currentUser.id,
      reason: reportReason,
    });

    setIsSubmittingReport(false);

    if (error) {
      if (error.code === '23505') {
        alert('You have already reported this comment.');
      } else {
        alert('Failed to send report. Please try again.');
      }
    } else {
      alert(
        'Report submitted successfully. Thank you for keeping the community safe!'
      );
    }

    setReportingCommentId(null);
    setReportReason('');
  };

  const handleShare = async (post) => {
    const shareText = post.isCommunityPost
      ? `Check out this community story from ${post.user} on BioSight!`
      : `Check out this ${post.common_name} found by ${post.user} on BioSight!`;
    const title = post.isCommunityPost ? 'BioSight Community Story' : 'BioSight Discovery';

    // 1) Prefer the native share sheet (Android/iOS app + browsers that support it).
    //    @capacitor/share uses the OS share sheet on native and the Web Share API on web.
    try {
      const { Share } = await import('@capacitor/share');
      await Share.share({
        title,
        text: shareText,
        url: window.location.href,
        dialogTitle: title,
      });
      return;
    } catch (error) {
      // User cancelled the share sheet — do nothing.
      if (error && /cancel/i.test(String(error?.message || error))) return;
    }

    // 2) Fallback: browser Web Share API (some browsers expose it directly).
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title,
          text: shareText,
          url: window.location.href,
        });
        return;
      } catch (error) {
        if (error && /abort/i.test(String(error?.name || error))) return;
      }
    }

    // 3) Last resort: copy the link + caption to the clipboard.
    const fullText = `${shareText}\n${window.location.href}`;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(fullText);
        alert('Link and caption copied to clipboard!');
      } else {
        const textArea = document.createElement('textarea');
        textArea.value = fullText;
        textArea.style.position = 'absolute';
        textArea.style.left = '-999999px';
        document.body.prepend(textArea);
        textArea.select();
        document.execCommand('copy');
        textArea.remove();
        alert('Link copied! (Legacy mode)');
      }
    } catch (error) {
      alert('Failed to copy link.');
    }
  };

  const storyCount = posts.filter((post) => post.isCommunityPost).length;
  const sightingCount = posts.length - storyCount;
  const explorerCount = new Set(posts.map((post) => post.owner_id).filter(Boolean))
    .size;

  const filteredPosts = posts.filter((post) => {
    if (activeFilter === 'stories') return post.isCommunityPost;
    if (activeFilter === 'sightings') return !post.isCommunityPost;
    return true;
  });

  const volunteerEventCount = events.filter((event) => event.joined).length;
  const upcomingEventCount = events.filter((event) => !event.isPast).length;

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-stone-50 pb-24 font-sans text-slate-800 selection:bg-emerald-500/30 transition-colors duration-500 dark:bg-slate-950 dark:text-white">
      <div className="pointer-events-none fixed left-[-10%] top-[15%] h-[50%] w-[50%] rounded-full bg-emerald-400/10 blur-[120px] dark:bg-emerald-500/5" />
      <div className="pointer-events-none fixed bottom-[10%] right-[-5%] h-[40%] w-[40%] rounded-full bg-green-500/10 blur-[120px] dark:bg-lime-500/5" />

      <header className="sticky top-0 z-40 border-b border-white/20 bg-white/70 backdrop-blur-xl transition-colors duration-500 dark:border-slate-800/50 dark:bg-slate-950/70">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Link href="/dashboard" aria-label="Back to dashboard">
              <button className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white/60 text-slate-600 shadow-sm transition-all hover:scale-105 hover:bg-white dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300 dark:hover:bg-slate-800">
                <ArrowLeft size={20} strokeWidth={2.5} />
              </button>
            </Link>
            <div className="min-w-0">
              <h1 className="truncate text-xl font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 to-green-600">
                Community
              </h1>
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
                Field notes & sightings
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Link href="/scanner" aria-label="Scan wildlife">
              <button className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white/60 text-slate-500 shadow-sm transition-all hover:scale-105 hover:text-emerald-600 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300 dark:hover:text-emerald-400">
                <ScanLine size={18} strokeWidth={2.5} />
              </button>
            </Link>
            <button
              onClick={openComposer}
              className="flex items-center gap-1.5 rounded-full bg-gradient-to-r from-emerald-600 to-green-600 px-4 py-2.5 text-sm font-bold text-white shadow-md shadow-emerald-500/20 transition-all hover:scale-105 hover:shadow-emerald-500/40"
            >
              <Plus size={16} strokeWidth={2.5} /> Post
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-3xl space-y-5 px-4 pt-5 sm:px-6">
        <section className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-emerald-900 via-emerald-800 to-green-700 p-5 text-white sm:p-6">
          <div className="pointer-events-none absolute -right-8 -top-10 h-36 w-36 rounded-full bg-lime-300/20 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-12 left-10 h-32 w-32 rounded-full bg-white/10 blur-2xl" />

          <div className="relative z-10">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[10px] font-black uppercase tracking-[0.14em] text-emerald-50 backdrop-blur-md">
              <ShieldCheck size={12} /> Admin-reviewed community
            </span>
            <h2 className="mt-3 text-2xl font-black tracking-tight sm:text-3xl">
              Stories from the field
            </h2>
            <p className="mt-1 max-w-lg text-sm font-medium leading-relaxed text-emerald-100/90">
              Share observations, questions, and moments from Mindoro. Every
              post is reviewed before it appears in the feed.
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-50 backdrop-blur-md">
                <Sparkles size={12} className="text-lime-300" /> {posts.length}{' '}
                approved
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-50 backdrop-blur-md">
                <Users size={12} className="text-lime-300" /> {explorerCount}{' '}
                explorers
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-50 backdrop-blur-md">
                <PenLine size={12} className="text-lime-300" /> {storyCount}{' '}
                stories
              </span>
            </div>
          </div>
        </section>

        {currentUser ? (
          <section className="rounded-[1.75rem] border border-white bg-white/90 p-4 shadow-lg shadow-slate-200/40 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/80 dark:shadow-black/20">
            <div className="flex items-center gap-3">
              <ProfileAvatar
                name={currentUser.user_metadata?.full_name || 'Bio Explorer'}
                url={currentUser.user_metadata?.avatar_url}
                emoji={currentUser.user_metadata?.avatar_emoji}
              />
              <button
                onClick={openComposer}
                className="flex-1 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-left text-sm font-medium text-slate-400 transition-colors hover:border-emerald-200 hover:bg-emerald-50/50 hover:text-emerald-700 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-400 dark:hover:border-emerald-500/30 dark:hover:bg-emerald-500/10 dark:hover:text-emerald-400"
              >
                Share a field note, question, or story...
              </button>
            </div>

            <div className="mt-3 flex items-center gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
              <button
                onClick={openComposer}
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-bold text-slate-500 transition-colors hover:bg-emerald-50 hover:text-emerald-700 dark:text-slate-400 dark:hover:bg-emerald-500/10 dark:hover:text-emerald-400"
              >
                <ImagePlus size={15} /> Photo
              </button>
              <button
                onClick={openComposer}
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-bold text-slate-500 transition-colors hover:bg-emerald-50 hover:text-emerald-700 dark:text-slate-400 dark:hover:bg-emerald-500/10 dark:hover:text-emerald-400"
              >
                <MapPin size={15} /> Location
              </button>
              <button
                onClick={openComposer}
                className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm shadow-emerald-500/20 transition-all hover:bg-emerald-700 hover:scale-105"
              >
                <PenLine size={14} /> Create post
              </button>
            </div>
          </section>
        ) : (
          <section className="flex flex-col gap-3 rounded-[1.75rem] border border-emerald-100 bg-white/90 p-5 shadow-lg shadow-slate-200/40 dark:border-emerald-500/20 dark:bg-slate-900/80 dark:shadow-black/20 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400">
                <Users size={20} />
              </div>
              <div>
                <p className="text-sm font-black text-slate-800 dark:text-white">
                  Join the conversation
                </p>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Sign in to post, like, and comment.
                </p>
              </div>
            </div>
            <Link
              href="/login"
              className="rounded-full bg-gradient-to-r from-emerald-600 to-green-600 px-5 py-2.5 text-center text-sm font-bold text-white shadow-md shadow-emerald-500/20 transition-all hover:scale-105"
            >
              Sign in
            </Link>
          </section>
        )}

        {/* Community Events */}
        <section
          id="events"
          className="overflow-hidden rounded-[2rem] border border-white/80 bg-white/90 shadow-xl shadow-slate-200/40 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/80 dark:shadow-black/20"
        >
          <div className="relative overflow-hidden bg-gradient-to-br from-emerald-900 via-emerald-800 to-green-700 p-5 text-white sm:p-6">
            <div className="pointer-events-none absolute -right-6 -top-10 h-32 w-32 rounded-full bg-lime-300/20 blur-2xl" />
            <div className="pointer-events-none absolute -bottom-12 left-12 h-28 w-28 rounded-full bg-white/10 blur-2xl" />
            <div className="relative z-10 flex flex-wrap items-start justify-between gap-4">
              <div className="max-w-lg">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[10px] font-black uppercase tracking-[0.14em] text-emerald-50 backdrop-blur-md">
                  <CalendarDays size={12} /> Community events
                </span>
                <h2 className="mt-3 text-2xl font-black tracking-tight sm:text-3xl">
                  Volunteer in the field
                </h2>
                <p className="mt-1 text-sm font-medium leading-relaxed text-emerald-100/90">
                  Join shore cleanups, bat counts, planting days, and other
                  Mindoro conservation activities.
                </p>
              </div>

              {currentUser?.user_metadata?.role === 'admin' && (
                <button
                  onClick={openEventComposer}
                  className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2.5 text-sm font-black text-emerald-900 shadow-lg transition-all hover:scale-105 hover:bg-lime-50"
                >
                  <CalendarPlus size={16} strokeWidth={2.5} /> Create Event
                </button>
              )}
            </div>

            <div className="relative z-10 mt-4 flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-50 backdrop-blur-md">
                <CalendarClock size={12} className="text-lime-300" /> {upcomingEventCount} upcoming
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-50 backdrop-blur-md">
                <HandHeart size={12} className="text-lime-300" /> {volunteerEventCount} joined
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-50 backdrop-blur-md">
                <ClipboardList size={12} className="text-lime-300" /> Admin posted
              </span>
            </div>
          </div>

          <div className="space-y-4 p-4 sm:p-5">
            {eventSuccess && (
              <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/90 p-4 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300 animate-in fade-in slide-in-from-top-2 duration-300">
                <CheckCircle2 size={19} className="mt-0.5 shrink-0" />
                <p className="min-w-0 flex-1 text-sm font-black">Event published</p>
                <button
                  onClick={() => setEventSuccess(false)}
                  className="rounded-full p-1 text-emerald-500 transition hover:bg-emerald-100 dark:hover:bg-emerald-500/20"
                  aria-label="Dismiss event success"
                >
                  <X size={16} />
                </button>
              </div>
            )}

            {eventsError && (
              <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-sm font-semibold text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">
                {eventsError}
              </div>
            )}

            {events.length === 0 && !eventsError ? (
              <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-200 px-5 py-12 text-center dark:border-slate-700">
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-400 dark:bg-emerald-500/10 dark:text-emerald-400">
                  <Leaf size={28} />
                </div>
                <p className="text-lg font-black text-slate-800 dark:text-white">
                  No events yet
                </p>
                <p className="mt-1 max-w-sm text-sm font-medium text-slate-500 dark:text-slate-400">
                  Shore cleanups, bat counting, and other field events will
                  appear here.
                </p>
                {currentUser?.user_metadata?.role === 'admin' && (
                  <button
                    onClick={openEventComposer}
                    className="mt-5 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-emerald-600 to-green-600 px-5 py-3 text-sm font-bold text-white shadow-md shadow-emerald-500/20 transition-all hover:scale-105"
                  >
                    <CalendarPlus size={16} /> Create an event
                  </button>
                )}
              </div>
            ) : (
              events.map((event, index) => {
                const expanded = expandedEventId === event.id;
                const joining = joiningEventId === event.id;
                const percentage = event.capacity
                  ? Math.min(100, Math.round((event.volunteerCount / event.capacity) * 100))
                  : 0;

                return (
                  <article
                    key={event.id}
                    className="animate-in fade-in slide-in-from-bottom-4 duration-500 fill-mode-both overflow-hidden rounded-[1.75rem] border border-slate-100 bg-white shadow-sm transition-shadow hover:shadow-lg dark:border-slate-800 dark:bg-slate-900/70"
                    style={{ animationDelay: `${Math.min(index, 6) * 60}ms` }}
                  >
                    <div className="p-5">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[9px] font-black uppercase tracking-wider text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
                              <Leaf size={10} /> {event.category}
                            </span>
                            {event.isPast && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[9px] font-black uppercase tracking-wider text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                                <CalendarClock size={10} /> Past event
                              </span>
                            )}
                            {event.isFull && !event.isPast && !event.joined && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-[9px] font-black uppercase tracking-wider text-amber-700 dark:bg-amber-500/10 dark:text-amber-300">
                                <UserPlus size={10} /> Full
                              </span>
                            )}
                            {event.isOrganizer && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-2.5 py-1 text-[9px] font-black uppercase tracking-wider text-violet-600 dark:bg-violet-500/10 dark:text-violet-300">
                                <ShieldCheck size={10} /> Organizer
                              </span>
                            )}
                          </div>

                          <h3 className="mt-3 text-xl font-black tracking-tight text-slate-900 dark:text-white">
                            {event.title}
                          </h3>

                          <div className="mt-3 grid gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400 sm:grid-cols-2">
                            <span className="inline-flex items-center gap-1.5">
                              <CalendarDays size={14} className="text-emerald-500" />
                              {new Date(event.event_start).toLocaleString(undefined, {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric',
                                hour: 'numeric',
                                minute: '2-digit',
                              })}
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                              <MapPin size={14} className="text-emerald-500" />
                              {event.location || 'Mindoro, Philippines'}
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                              <Users size={14} className="text-emerald-500" />
                              {event.volunteerCount} volunteer{event.volunteerCount === 1 ? '' : 's'}
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                              <ShieldCheck size={14} className="text-emerald-500" />
                              {event.organizer_name || 'BioSight Admin'}
                            </span>
                          </div>

                          {event.capacity && (
                            <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-lime-400 transition-all"
                                style={{ width: `${percentage}%` }}
                              />
                            </div>
                          )}
                        </div>

                        <div className="flex shrink-0 flex-col items-stretch gap-2">
                          <button
                            onClick={() => toggleVolunteer(event)}
                            disabled={joining || event.isPast || (!event.joined && event.isFull)}
                            className={`inline-flex items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-black shadow-md transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
                              event.joined
                                ? 'bg-white text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-50 dark:bg-slate-800 dark:text-emerald-300 dark:ring-emerald-500/30 dark:hover:bg-emerald-500/10'
                                : 'bg-gradient-to-r from-emerald-600 to-green-600 text-white shadow-emerald-500/20 hover:scale-[1.03] hover:shadow-emerald-500/40'
                            }`}
                          >
                            {joining ? (
                              <Loader2 size={16} className="animate-spin" />
                            ) : event.joined ? (
                              <CalendarCheck size={16} strokeWidth={2.5} />
                            ) : (
                              <HandHeart size={16} strokeWidth={2.5} />
                            )}
                            {event.isPast
                              ? 'Event ended'
                              : !event.joined && event.isFull
                                ? 'Event full'
                                : event.joined
                                  ? 'Volunteering'
                                  : 'Volunteer'}
                          </button>

                          <button
                            onClick={() => setExpandedEventId(expanded ? null : event.id)}
                            className="inline-flex items-center justify-center gap-1.5 rounded-full border border-slate-200 px-4 py-2 text-[11px] font-black uppercase tracking-wider text-slate-500 transition hover:border-emerald-200 hover:text-emerald-700 dark:border-slate-700 dark:text-slate-400 dark:hover:border-emerald-500/30 dark:hover:text-emerald-300"
                          >
                            <ClipboardList size={13} />
                            {expanded ? 'Hide roster' : 'View roster'}
                          </button>
                        </div>
                      </div>

                      {event.description && (
                        <p className="mt-4 text-sm font-medium leading-relaxed text-slate-600 dark:text-slate-300">
                          {event.description}
                        </p>
                      )}

                      {expanded && (
                        <div className="mt-4 animate-in fade-in slide-in-from-top-2 duration-300 rounded-2xl border border-slate-100 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/40">
                          <div className="mb-3 flex items-center justify-between gap-3">
                            <p className="text-[10px] font-black uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
                              Volunteer roster
                            </p>
                            <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[9px] font-black uppercase tracking-wider text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
                              {event.volunteerCount}
                              {event.capacity ? ` / ${event.capacity}` : ''}
                            </span>
                          </div>

                          {event.volunteers.length === 0 ? (
                            <p className="py-2 text-center text-xs font-medium italic text-slate-400">
                              No volunteers yet. Be the first to join.
                            </p>
                          ) : (
                            <div className="grid gap-2">
                              {event.volunteers.map((volunteer) => (
                                <div
                                  key={volunteer.id}
                                  className="flex items-center gap-2.5 rounded-xl border border-white bg-white px-3 py-2.5 shadow-sm dark:border-slate-800 dark:bg-slate-800/70"
                                >
                                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-[11px] font-black text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                                    {(volunteer.volunteer_name || 'B').charAt(0).toUpperCase()}
                                  </span>
                                  <span className="min-w-0 flex-1 truncate text-sm font-bold text-slate-700 dark:text-slate-200">
                                    {volunteer.volunteer_name || 'Bio Explorer'}
                                    {volunteer.user_id === currentUser?.id && (
                                      <span className="ml-2 rounded-full bg-emerald-50 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
                                        You
                                      </span>
                                    )}
                                  </span>
                                  <span className="text-[10px] font-semibold text-slate-400">
                                    {new Date(volunteer.created_at).toLocaleDateString(undefined, {
                                      month: 'short',
                                      day: 'numeric',
                                    })}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </section>
        {postSuccess && (
          <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/90 p-4 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300 animate-in fade-in slide-in-from-top-2 duration-300">
            <CheckCircle2 size={19} className="mt-0.5 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-black">Post submitted for review</p>
              <p className="mt-0.5 text-xs font-medium text-emerald-700/80 dark:text-emerald-300/80">
                An admin will review it before it appears in the community feed.
              </p>
            </div>
            <button
              onClick={() => setPostSuccess(false)}
              className="rounded-full p-1 text-emerald-500 transition hover:bg-emerald-100 dark:hover:bg-emerald-500/20"
              aria-label="Dismiss"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {myPendingPosts.length > 0 && (
          <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">
            <Clock size={19} className="mt-0.5 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-black">
                {myPendingPosts.length} post
                {myPendingPosts.length === 1 ? '' : 's'} awaiting review
              </p>
              <p className="mt-0.5 truncate text-xs font-medium text-amber-700/80 dark:text-amber-300/80">
                {myPendingPosts[0].description || 'Photo post'} ·{' '}
                {timeAgo(myPendingPosts[0].created_at)}
              </p>
            </div>
          </div>
        )}

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <span className="shrink-0 text-[10px] font-black uppercase tracking-[0.16em] text-slate-400">
            Feed
          </span>
          {FILTERS.map((filter) => {
            const count =
              filter.id === 'all'
                ? posts.length
                : filter.id === 'sightings'
                  ? sightingCount
                  : storyCount;

            return (
              <button
                key={filter.id}
                onClick={() => setActiveFilter(filter.id)}
                className={`shrink-0 rounded-full px-3.5 py-2 text-[11px] font-bold transition-all ${
                  activeFilter === filter.id
                    ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-500/20'
                    : 'bg-white text-slate-500 shadow-sm hover:bg-emerald-50 hover:text-emerald-700 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-emerald-500/10 dark:hover:text-emerald-400'
                }`}
              >
                {filter.label}
                <span
                  className={`ml-1.5 rounded-full px-1.5 py-0.5 text-[9px] ${
                    activeFilter === filter.id
                      ? 'bg-white/20 text-white'
                      : 'bg-slate-100 text-slate-400 dark:bg-slate-800'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
          <button
            onClick={loadFeed}
            disabled={loading}
            aria-label="Refresh feed"
            className="ml-auto flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-slate-400 shadow-sm transition hover:text-emerald-600 disabled:opacity-50 dark:bg-slate-900 dark:hover:text-emerald-400"
          >
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>

        {feedError && (
          <div className="flex flex-col gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm font-bold">{feedError}</p>
            <button
              onClick={loadFeed}
              className="rounded-full bg-rose-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-rose-700"
            >
              Try again
            </button>
          </div>
        )}

        {loading ? (
          <div className="flex flex-col items-center justify-center py-32 opacity-70">
            <div className="mb-4 h-12 w-12 animate-spin rounded-full border-4 border-emerald-500/30 border-t-emerald-500" />
            <p className="animate-pulse text-sm font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">
              Syncing community...
            </p>
          </div>
        ) : filteredPosts.length > 0 ? (
          <div className="space-y-5">
            {filteredPosts.map((post, index) => (
              <article
                key={post.id}
                id={`post-${post.id}`}
                className="scroll-mt-24 overflow-hidden rounded-[2rem] border border-white bg-white/90 shadow-lg shadow-slate-200/40 backdrop-blur-md transition-shadow hover:shadow-xl hover:shadow-emerald-500/5 dark:border-slate-800 dark:bg-slate-900/80 dark:shadow-black/20 animate-in fade-in slide-in-from-bottom-6 duration-500 fill-mode-both"
                style={{ animationDelay: `${Math.min(index, 6) * 70}ms` }}
              >
                <div className="flex items-start justify-between gap-3 p-4 pb-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <ProfileAvatar
                      name={post.user}
                      url={post.avatarUrl}
                      emoji={post.avatarEmoji}
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h3 className="truncate text-sm font-black leading-tight text-slate-800 dark:text-white">
                          {post.user}
                        </h3>
                        {post.isCommunityPost ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-violet-600 dark:bg-violet-500/10 dark:text-violet-300">
                            <PenLine size={9} /> Story
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
                            <ShieldCheck size={9} /> Verified
                          </span>
                        )}
                        {post.isOwn && (
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-slate-400 dark:bg-slate-800">
                            You
                          </span>
                        )}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                        <span className="inline-flex items-center gap-1">
                          <MapPin size={10} className="text-emerald-500" />
                          {post.location}
                        </span>
                        <span className="text-slate-300 dark:text-slate-600">
                          ·
                        </span>
                        <span>{post.time}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {post.image && (
                  <div className="mx-4 overflow-hidden rounded-2xl bg-slate-100 dark:bg-slate-800">
                    {post.isCommunityPost ? (
                      <img
                        src={post.image}
                        alt={post.caption || 'Community post'}
                        loading="lazy"
                        className="max-h-[520px] w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.23,1,0.32,1)] hover:scale-[1.02]"
                      />
                    ) : (
                      <Link href={`/sighting?id=${post.sightingId}`}>
                        <img
                          src={post.image}
                          alt={post.common_name || 'Wildlife sighting'}
                          loading="lazy"
                          className="max-h-[520px] w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.23,1,0.32,1)] hover:scale-[1.02]"
                        />
                      </Link>
                    )}
                  </div>
                )}

                {post.isCommunityPost && !post.image && (
                  <div className="mx-4 rounded-2xl border border-emerald-100 bg-gradient-to-br from-emerald-50 via-lime-50 to-white p-5 dark:border-emerald-500/20 dark:from-emerald-500/10 dark:via-lime-500/5 dark:to-slate-900">
                    <Quote size={18} className="mb-2 text-emerald-400" />
                    <p className="whitespace-pre-wrap text-[15px] font-semibold leading-relaxed text-slate-800 dark:text-slate-100">
                      {post.caption || 'Shared a photo'}
                    </p>
                  </div>
                )}

                <div className="px-4 pt-3">
                  {!post.isCommunityPost && (
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
                        <Leaf size={11} /> {post.common_name || 'Wildlife'}
                      </span>
                      {post.danger && (
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-black uppercase tracking-wider ${
                            post.danger === 'Safe'
                              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300'
                              : 'bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-300'
                          }`}
                        >
                          {post.danger}
                        </span>
                      )}
                    </div>
                  )}

                  {post.isCommunityPost ? (
                    post.image &&
                    post.caption && (
                      <p className="whitespace-pre-wrap text-sm font-medium leading-relaxed text-slate-700 dark:text-slate-300">
                        {post.caption}
                      </p>
                    )
                  ) : (
                    <p className="text-sm font-medium leading-relaxed text-slate-700 dark:text-slate-300">
                      <span className="mr-2 font-black text-slate-900 dark:text-white">
                        {post.user}
                      </span>
                      {post.caption}
                    </p>
                  )}
                </div>

                <div className="mt-3 flex items-center gap-2 border-t border-slate-100 px-4 py-3 dark:border-slate-800/60">
                  <button
                    onClick={() => toggleLike(post, post.isLiked)}
                    className={`flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-bold transition-all duration-300 hover:scale-105 ${
                      post.isLiked
                        ? 'bg-rose-50 text-rose-500 dark:bg-rose-500/10'
                        : 'bg-slate-50 text-slate-500 hover:bg-rose-50 hover:text-rose-500 dark:bg-slate-800 dark:hover:bg-rose-500/10'
                    }`}
                  >
                    <Heart
                      size={17}
                      strokeWidth={2.5}
                      fill={post.isLiked ? 'currentColor' : 'none'}
                      className={post.isLiked ? 'animate-in zoom-in duration-300' : ''}
                    />
                    {post.likes}
                  </button>

                  <button
                    onClick={() => toggleCommentSection(post.id)}
                    className="flex items-center gap-1.5 rounded-full bg-slate-50 px-3.5 py-2 text-sm font-bold text-slate-500 transition-all duration-300 hover:scale-105 hover:bg-emerald-50 hover:text-emerald-600 dark:bg-slate-800 dark:hover:bg-emerald-500/10 dark:hover:text-emerald-400"
                  >
                    <MessageCircle size={17} strokeWidth={2.5} />
                    {post.comments.length}
                  </button>

                  <button
                    onClick={() => handleShare(post)}
                    aria-label="Share post"
                    className={`flex h-9 w-9 items-center justify-center rounded-full bg-slate-50 text-slate-500 transition-all duration-300 hover:scale-105 hover:bg-green-50 hover:text-green-600 dark:bg-slate-800 dark:hover:bg-green-500/10 dark:hover:text-green-400 ${
                      post.isCommunityPost ? 'ml-auto' : ''
                    }`}
                  >
                    <Share2 size={16} strokeWidth={2.5} />
                  </button>

                  {!post.isCommunityPost && (
                    <Link
                      href={`/sighting?id=${post.sightingId}`}
                      className="ml-auto inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-2 text-[10px] font-black uppercase tracking-wider text-emerald-700 transition-colors hover:bg-emerald-100 dark:bg-emerald-500/10 dark:text-emerald-300 dark:hover:bg-emerald-500/20"
                    >
                      Field log <ArrowUpRight size={12} />
                    </Link>
                  )}
                </div>

                {post.showComments && (
                  <div className="border-t border-slate-100 bg-slate-50/60 px-4 py-4 dark:border-slate-800/60 dark:bg-slate-900/40 animate-in slide-in-from-top-2 duration-300">
                    <div className="mb-4 max-h-64 space-y-3 overflow-y-auto scrollbar-hide">
                      {post.comments.length === 0 ? (
                        <p className="py-2 text-center text-xs font-medium italic text-slate-400">
                          Start the conversation.
                        </p>
                      ) : (
                        post.comments.map((comment) => (
                          <div key={comment.id} className="flex gap-2.5">
                            <ProfileAvatar
                              name={comment.user_name}
                              url={comment.avatarUrl}
                              emoji={comment.avatarEmoji}
                              className="h-8 w-8 text-[11px]"
                            />
                            <div className="min-w-0 flex-1 rounded-2xl border border-slate-100 bg-white px-3 py-2 shadow-sm dark:border-slate-700/60 dark:bg-slate-800">
                              <div className="flex items-center justify-between gap-2">
                                <span className="truncate text-xs font-black text-slate-800 dark:text-white">
                                  {comment.user_name}
                                </span>
                                <div className="flex shrink-0 items-center gap-1">
                                  <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                                    {timeAgo(comment.created_at)}
                                  </span>
                                  {currentUser &&
                                    comment.user_id !== currentUser.id && (
                                      <button
                                        onClick={() => setReportingCommentId(comment.id)}
                                        className="text-slate-300 transition-colors hover:text-rose-500 dark:text-slate-600 dark:hover:text-rose-400"
                                        title="Report this comment"
                                      >
                                        <Flag size={11} strokeWidth={2.5} />
                                      </button>
                                    )}
                                </div>
                              </div>
                              <p className="mt-1 text-sm font-medium leading-relaxed text-slate-600 dark:text-slate-300">
                                {comment.content}
                              </p>
                            </div>
                          </div>
                        ))
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <ProfileAvatar
                        name={currentUser?.user_metadata?.full_name || 'Bio Explorer'}
                        url={currentUser?.user_metadata?.avatar_url}
                        emoji={currentUser?.user_metadata?.avatar_emoji}
                        className="h-9 w-9 text-xs"
                      />
                      <input
                        type="text"
                        placeholder="Add a comment..."
                        value={post.newCommentText}
                        onChange={(e) =>
                          handleCommentChange(post.id, e.target.value)
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            submitComment(post, post.newCommentText);
                          }
                        }}
                        className="min-w-0 flex-1 rounded-full border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 outline-none transition-all placeholder:text-slate-400 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      />
                      <button
                        onClick={() => submitComment(post, post.newCommentText)}
                        disabled={!post.newCommentText.trim()}
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white shadow-md shadow-emerald-500/20 transition-all hover:bg-emerald-700 hover:scale-105 disabled:opacity-50 disabled:hover:scale-100"
                      >
                        <Send size={16} strokeWidth={2.5} className="ml-0.5" />
                      </button>
                    </div>
                  </div>
                )}
              </article>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center rounded-[2rem] border border-white bg-white/80 py-20 shadow-lg shadow-slate-200/40 dark:border-slate-800 dark:bg-slate-900/70 dark:shadow-black/20">
            <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-emerald-50 text-emerald-300 dark:bg-emerald-500/10 dark:text-emerald-500">
              {activeFilter === 'stories' ? (
                <PenLine size={32} />
              ) : activeFilter === 'sightings' ? (
                <Camera size={32} />
              ) : (
                <ImageIcon size={32} />
              )}
            </div>
            <p className="text-lg font-black text-slate-800 dark:text-white">
              {activeFilter === 'stories'
                ? 'No community stories yet'
                : activeFilter === 'sightings'
                  ? 'No verified sightings yet'
                  : "It's quiet out here..."}
            </p>
            <p className="mt-1 max-w-xs text-center text-sm font-medium text-slate-500 dark:text-slate-400">
              {activeFilter === 'stories'
                ? 'Share a field note or question. It will appear after an admin reviews it.'
                : activeFilter === 'sightings'
                  ? 'Scan a wildlife discovery to add it to the community feed.'
                  : 'Be the first to share a field note or wildlife discovery.'}
            </p>
            {currentUser && (
              <button
                onClick={openComposer}
                className="mt-5 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-emerald-600 to-green-600 px-5 py-3 text-sm font-bold text-white shadow-md shadow-emerald-500/20 transition-all hover:scale-105"
              >
                <PenLine size={16} /> Create a post
              </button>
            )}
          </div>
        )}
      </main>

      {isComposerOpen && (
        <div className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-950/50 backdrop-blur-sm sm:items-center sm:p-4 animate-in fade-in duration-300">
          <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-[2rem] border border-white/20 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900 sm:rounded-[2rem] animate-in slide-in-from-bottom-8 sm:zoom-in-95 duration-300">
            <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-slate-100 bg-white/90 px-5 py-4 backdrop-blur dark:border-slate-800 dark:bg-slate-900/90">
              <div>
                <h3 className="text-lg font-black text-slate-800 dark:text-white">
                  Create a post
                </h3>
                <p className="mt-0.5 text-[11px] font-medium text-slate-400">
                  Every post is reviewed before it goes live.
                </p>
              </div>
              <button
                onClick={closeComposer}
                disabled={posting}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500 transition hover:bg-slate-200 disabled:opacity-50 dark:bg-slate-800 dark:hover:bg-slate-700"
                aria-label="Close composer"
              >
                <X size={18} strokeWidth={2.5} />
              </button>
            </div>

            <div className="space-y-4 p-5">
              <div className="flex items-center gap-3">
                <ProfileAvatar
                  name={currentUser?.user_metadata?.full_name || 'Bio Explorer'}
                  url={currentUser?.user_metadata?.avatar_url}
                  emoji={currentUser?.user_metadata?.avatar_emoji}
                />
                <div>
                  <p className="text-sm font-black text-slate-800 dark:text-white">
                    {currentUser?.user_metadata?.full_name || 'Bio Explorer'}
                  </p>
                  <p className="mt-0.5 inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                    <Clock size={10} /> Pending admin review
                  </p>
                </div>
              </div>

              <div>
                <textarea
                  value={postText}
                  onChange={(e) => setPostText(e.target.value)}
                  maxLength={1000}
                  rows={6}
                  placeholder="What did you observe, learn, or want to share with the community?"
                  className="w-full resize-none rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm font-medium leading-relaxed text-slate-800 outline-none transition-all placeholder:text-slate-400 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                <div className="mt-1 text-right text-[10px] font-bold text-slate-400">
                  {postText.length}/1000
                </div>
              </div>

              {postImagePreview ? (
                <div className="relative overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-700">
                  <img
                    src={postImagePreview}
                    alt="Post preview"
                    className="max-h-72 w-full object-cover"
                  />
                  <button
                    onClick={clearPostImage}
                    disabled={posting}
                    className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-md transition hover:bg-rose-600 disabled:opacity-50"
                    aria-label="Remove photo"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ) : (
                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-4 text-xs font-bold text-slate-500 transition hover:border-emerald-300 hover:bg-emerald-50/50 hover:text-emerald-700 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-400 dark:hover:border-emerald-500/30 dark:hover:bg-emerald-500/10 dark:hover:text-emerald-400">
                  <ImagePlus size={17} /> Add a photo (optional)
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePostImageChange}
                    disabled={posting}
                    className="sr-only"
                  />
                </label>
              )}

              <div>
                <label className="mb-1.5 block text-[10px] font-black uppercase tracking-[0.14em] text-slate-400">
                  Location (optional)
                </label>
                <div className="relative">
                  <MapPin
                    size={15}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-emerald-500"
                  />
                  <input
                    type="text"
                    value={postLocation}
                    onChange={(e) => setPostLocation(e.target.value)}
                    placeholder="e.g. Mount Halcon, Mindoro"
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm font-medium text-slate-800 outline-none transition-all placeholder:text-slate-400 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
              </div>

              {postError && (
                <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] font-bold text-rose-600 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-400">
                  {postError}
                </p>
              )}

              <div className="flex gap-2 pt-1">
                <button
                  onClick={closeComposer}
                  disabled={posting}
                  className="flex-1 rounded-full border border-slate-200 bg-white py-3 text-sm font-bold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                >
                  Cancel
                </button>
                <button
                  onClick={submitPost}
                  disabled={posting || (!postText.trim() && !postImageFile)}
                  className="flex flex-[1.4] items-center justify-center gap-2 rounded-full bg-gradient-to-r from-emerald-600 to-green-600 py-3 text-sm font-bold text-white shadow-md shadow-emerald-500/20 transition-all hover:from-emerald-500 hover:to-green-500 hover:scale-[1.01] disabled:opacity-50 disabled:hover:scale-100"
                >
                  {posting ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <Send size={16} />
                  )}
                  {posting ? 'Submitting...' : 'Submit for review'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {isEventComposerOpen && (
        <div className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-950/50 backdrop-blur-sm sm:items-center sm:p-4 animate-in fade-in duration-300">
          <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-t-[2rem] border border-white/20 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900 sm:rounded-[2rem] animate-in slide-in-from-bottom-8 sm:zoom-in-95 duration-300">
            <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-slate-100 bg-white/90 px-5 py-4 backdrop-blur dark:border-slate-800 dark:bg-slate-900/90">
              <div>
                <h3 className="text-lg font-black text-slate-800 dark:text-white">
                  Create an event
                </h3>
                <p className="mt-0.5 text-[11px] font-medium text-slate-400">
                  Events are published to the whole community immediately.
                </p>
              </div>
              <button
                onClick={closeEventComposer}
                disabled={eventSaving}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500 transition hover:bg-slate-200 disabled:opacity-50 dark:bg-slate-800 dark:hover:bg-slate-700"
                aria-label="Close event composer"
              >
                <X size={18} strokeWidth={2.5} />
              </button>
            </div>

            <div className="space-y-4 p-5">
              <div>
                <label className="mb-1.5 block text-[10px] font-black uppercase tracking-[0.14em] text-slate-400">
                  Event title
                </label>
                <input
                  type="text"
                  value={eventTitle}
                  onChange={(event) => setEventTitle(event.target.value)}
                  maxLength={120}
                  placeholder="e.g. Shore Cleanup at Sabang Beach"
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-bold text-slate-800 outline-none transition-all placeholder:text-slate-400 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-[10px] font-black uppercase tracking-[0.14em] text-slate-400">
                    Category
                  </label>
                  <select
                    value={eventCategory}
                    onChange={(event) => setEventCategory(event.target.value)}
                    className="w-full appearance-none rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-bold text-slate-800 outline-none transition-all focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    <option value="Cleanup">Shore Cleanup</option>
                    <option value="Monitoring">Monitoring / Bat Counting</option>
                    <option value="Planting">Planting</option>
                    <option value="Education">Education</option>
                    <option value="Rescue">Rescue / Aid</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-[10px] font-black uppercase tracking-[0.14em] text-slate-400">
                    Volunteer capacity (optional)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="1000"
                    value={eventCapacity}
                    onChange={(event) => setEventCapacity(event.target.value)}
                    placeholder="e.g. 25"
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-bold text-slate-800 outline-none transition-all placeholder:text-slate-400 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-[10px] font-black uppercase tracking-[0.14em] text-slate-400">
                  Location (optional)
                </label>
                <div className="relative">
                  <MapPin
                    size={15}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-emerald-500"
                  />
                  <input
                    type="text"
                    value={eventLocation}
                    onChange={(event) => setEventLocation(event.target.value)}
                    placeholder="e.g. Sabang Beach, Puerto Galera"
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm font-medium text-slate-800 outline-none transition-all placeholder:text-slate-400 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-[10px] font-black uppercase tracking-[0.14em] text-slate-400">
                    Starts
                  </label>
                  <input
                    type="datetime-local"
                    value={eventStart}
                    onChange={(event) => setEventStart(event.target.value)}
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-bold text-slate-800 outline-none transition-all focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-[10px] font-black uppercase tracking-[0.14em] text-slate-400">
                    Ends (optional)
                  </label>
                  <input
                    type="datetime-local"
                    value={eventEnd}
                    onChange={(event) => setEventEnd(event.target.value)}
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-bold text-slate-800 outline-none transition-all focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-[10px] font-black uppercase tracking-[0.14em] text-slate-400">
                  Description (optional)
                </label>
                <textarea
                  value={eventDescription}
                  onChange={(event) => setEventDescription(event.target.value)}
                  maxLength={2000}
                  rows={5}
                  placeholder="What should volunteers bring? What will we do there?"
                  className="w-full resize-none rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm font-medium leading-relaxed text-slate-800 outline-none transition-all placeholder:text-slate-400 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              {eventError && (
                <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] font-bold text-rose-600 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-400">
                  {eventError}
                </p>
              )}

              <div className="flex gap-2 pt-1">
                <button
                  onClick={closeEventComposer}
                  disabled={eventSaving}
                  className="flex-1 rounded-full border border-slate-200 bg-white py-3 text-sm font-bold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                >
                  Cancel
                </button>
                <button
                  onClick={submitEvent}
                  disabled={eventSaving || !eventTitle.trim() || !eventStart}
                  className="flex flex-[1.4] items-center justify-center gap-2 rounded-full bg-gradient-to-r from-emerald-600 to-green-600 py-3 text-sm font-bold text-white shadow-md shadow-emerald-500/20 transition-all hover:scale-[1.01] disabled:opacity-50 disabled:hover:scale-100"
                >
                  {eventSaving ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <CalendarPlus size={16} />
                  )}
                  {eventSaving ? 'Publishing...' : 'Publish Event'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {reportingCommentId && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="relative w-full max-w-sm rounded-[2rem] border border-slate-100 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900 animate-in zoom-in-95 duration-300 ease-out">
            <button
              onClick={() => {
                setReportingCommentId(null);
                setReportReason('');
              }}
              className="absolute right-4 top-4 text-slate-400 transition-colors hover:text-slate-600 dark:hover:text-white"
              aria-label="Close report dialog"
            >
              <X size={20} strokeWidth={2.5} />
            </button>

            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-500 dark:bg-rose-500/10">
              <Flag size={20} strokeWidth={2.5} />
            </div>

            <h3 className="mb-2 text-center text-xl font-bold tracking-tight text-slate-800 dark:text-white">
              Report Comment
            </h3>
            <p className="mb-6 text-center text-sm font-medium text-slate-500 dark:text-slate-400">
              Why are you reporting this message? Our team will review it.
            </p>

            <select
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              className="mb-6 w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-sm font-semibold text-slate-700 outline-none transition-colors focus:border-rose-400 focus:ring-1 focus:ring-rose-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
            >
              <option value="" disabled>
                Select a reason...
              </option>
              <option value="Spam / Bot">Spam / Bot</option>
              <option value="Inappropriate Language">Inappropriate Language</option>
              <option value="Harassment / Bullying">Harassment / Bullying</option>
              <option value="Hate Speech">Hate Speech</option>
              <option value="Other">Other</option>
            </select>

            <button
              onClick={submitReport}
              disabled={isSubmittingReport || !reportReason}
              className="w-full rounded-xl bg-rose-500 py-3.5 text-sm font-bold text-white shadow-lg shadow-rose-500/20 transition-all duration-300 hover:bg-rose-600 hover:shadow-rose-500/40 disabled:opacity-50"
            >
              {isSubmittingReport ? 'Sending...' : 'Submit Report'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}