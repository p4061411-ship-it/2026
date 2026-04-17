import React, { useState, useEffect, useRef } from 'react';
import { Heart, Award, MessageSquare, Sparkles, ChevronRight, Edit2, Zap, ArrowRight, Tv, QrCode, Ticket, EyeOff, MonitorPlay, X, User, Star, LogOut, Trash2 } from 'lucide-react';
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, onAuthStateChanged, signInWithCustomToken } from 'firebase/auth';
import { getFirestore, collection, onSnapshot, doc, setDoc, updateDoc, deleteDoc } from 'firebase/firestore';

// --- Firebase 환경 설정 ---
const firebaseConfig = {
  apiKey: "AIzaSyB7xps8ywi6rwJa6do61IQFAk4zzjA3UcI",
  authDomain: "project-5770696357559289208.firebaseapp.com",
  projectId: "project-5770696357559289208",
  storageBucket: "project-5770696357559289208.firebasestorage.app",
  messagingSenderId: "685655019102",
  appId: "1:685655019102:web:306c32ded7479ab795eecf",
  measurementId: "G-9EE2HJHQWP"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const appId = typeof __app_id !== 'undefined' ? __app_id : 'young-writers-2026';

const works = [
  { id: 1, title: '별 세 개가 떨어지다', author: '김채원', keyword: '#상실 #밤하늘', reviewQuote: '현실세계에서는 있을 법하지 않은 인물들의 사고와 반응과 정서 들이 낯선 감각을 일깨우며 순수하게 읽는 즐거움을 주는 동시에, 분명하고도 강렬한 서사 대신 이심전심에 가까운 감정의 공명을 일으킨다.', reviewer: '구병모(소설가)' },
  { id: 2, title: '추도', author: '길란', keyword: '#기억 #섬', reviewQuote: '가진 자들의 위선을 거침없는 필치로 포효하듯 뿜어낸다.', reviewer: '구병모(소설가)' },
  { id: 3, title: '나는 야구를 사랑해', author: '남의현', keyword: '#스포츠 #청춘', reviewQuote: '마지막 문장까지 읽고 나면 \'나는 야구를 사랑해\'라는 제목마저도 애틋해진다.', reviewer: '김연주(소설가)' },
  { id: 4, title: '허데오', author: '서장원', keyword: '#도시 #고립', reviewQuote: '그 자신의 최근 작품들을 갱신하며 최대치의 성취를 이루고 있었다.', reviewer: '정용준(소설가)' },
  { id: 5, title: '귀신이 없는 집', author: '위수정', keyword: '#미스터리 #공간', reviewQuote: '이 작가가 이제 졸작을 발표하기는 불가능한 수준에 올라섰음을 입증한다.', reviewer: '김형중(문학평론가)' },
  { id: 6, title: '일인야성', author: '이미상', keyword: '#여성 #야성', reviewQuote: '여러 겹으로 뒤집고 또 뒤집는 풍자의 연속은 객관적으로 봐도 충분히 예리했다.', reviewer: '임솔아(소설가)' },
  { id: 7, title: '우리의 적들이 산을 오를 때', author: '함윤이', keyword: '#연대 #투쟁', reviewQuote: '인간과 비인간의 스펙트럼을 넘나드는 이 기획에 기대어 우리는 환대 불가능한 타자성의 낯선 지대에 처음으로 진입할 수 있을지도 모른다.', reviewer: '강지희(문학평론가)' },
];

const App = () => {
  const [user, setUser] = useState(null);
  const [role, setRole] = useState(null); 
  const [showHostLogin, setShowHostLogin] = useState(false); 
  const [hostPwd, setHostPwd] = useState('');
  const [isJoined, setIsJoined] = useState(false);
  const [userName, setUserName] = useState('');
  const [reviews, setReviews] = useState([]);
  const [allVotes, setAllVotes] = useState([]); 
  const [activeTab, setActiveTab] = useState('home');
  const [selectedWork, setSelectedWork] = useState(null);
  const [votes, setVotes] = useState({ grand: '', special: '', specialName: '' });
  const [vibesFilter, setVibesFilter] = useState('All'); 
  const [isVoted, setIsVoted] = useState(false); 
  const [isAnonymous, setIsAnonymous] = useState(false); 
  const [showDashboard, setShowDashboard] = useState(false); 
  const [showCert, setShowCert] = useState(false); 
  const [showQR, setShowQR] = useState(false); 
  const [writingReviewFor, setWritingReviewFor] = useState(null); 
  const [toast, setToast] = useState(null); 
  const [reviewToDelete, setReviewToDelete] = useState(null); 

  useEffect(() => {
    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch(e) { console.error('Auth Error:', e); }
    };
    initAuth();
    const unsubscribe = onAuthStateChanged(auth, setUser);
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!user) return;
    const reviewsRef = collection(db, 'artifacts', appId, 'public', 'data', 'reviews');
    const unsubReviews = onSnapshot(reviewsRef, (snap) => {
      const data = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      data.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
      setReviews(data);
    }, console.error);

    const votesRef = collection(db, 'artifacts', appId, 'public', 'data', 'votes');
    const unsubVotes = onSnapshot(votesRef, (snap) => {
      const data = snap.docs.map(doc => doc.data());
      setAllVotes(data);
    }, console.error);

    return () => { unsubReviews(); unsubVotes(); };
  }, [user]);

  const showToastMessage = (message) => {
    setToast({ message });
    setTimeout(() => setToast(null), 3000);
  };

  const handleLike = async (reviewId, currentLikes) => {
    if (!user) return;
    try {
      const reviewDocRef = doc(db, 'artifacts', appId, 'public', 'data', 'reviews', reviewId);
      await updateDoc(reviewDocRef, { likes: (currentLikes || 0) + 1 });
    } catch(e) { console.error(e); }
  };

  const handleDeleteReview = async (reviewId) => {
    if (role !== 'host') return;
    try {
      await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'reviews', reviewId));
      showToastMessage('리뷰 삭제됨 🗑️');
    } catch(e) { console.error(e); }
    setReviewToDelete(null);
  };

  const submitVote = async () => {
    if (!votes.grand) return showToastMessage('대상을 선택해주세요! 😅');
    if (votes.special && !votes.specialName.trim()) return showToastMessage('특별상 이름을 지어주세요! 💡');
    if (!user) return;
    try {
      const voteRef = doc(db, 'artifacts', appId, 'public', 'data', 'votes', user.uid);
      await setDoc(voteRef, { grand: votes.grand, special: votes.special, specialName: votes.specialName, timestamp: Date.now() });
      setIsVoted(true);
      showToastMessage('투표 접수 완료! 🔒');
    } catch(e) { console.error(e); }
  };

  const submitReview = async (selectedTitle, comment) => {
    if (!selectedTitle || !comment.trim()) return showToastMessage("내용을 입력하세요!");
    if (!user) return;
    try {
      const reviewRef = doc(db, 'artifacts', appId, 'public', 'data', 'reviews', Date.now().toString());
      await setDoc(reviewRef, { author: isAnonymous ? '익명' : userName, work: selectedTitle, comment, likes: 0, timestamp: Date.now() });
      setWritingReviewFor(null);
      showToastMessage("리뷰 공유됨! 🎉");
      setActiveTab('community');
    } catch(e) { console.error(e); }
  };

  const calculateGrandWinner = () => {
    if (allVotes.length === 0) return '별 세 개가 떨어지다';
    const counts = {};
    allVotes.forEach(v => { counts[v.grand] = (counts[v.grand] || 0) + 1; });
    const sorted = Object.entries(counts).sort((a,b) => b[1]-a[1]);
    return sorted[0] ? sorted[0][0] : '별 세 개가 떨어지다';
  };

  const handleLogout = () => { setRole(null); setIsJoined(false); setShowHostLogin(false); setUserName(''); setHostPwd(''); setActiveTab('home'); };

  const globalStyle = `
    @import url('https://cdn.jsdelivr.net/gh/orioncactus/pretendard/dist/web/static/pretendard.css');
    @import url('https://fonts.googleapis.com/css2?family=Noto+Serif+KR:wght@700;900&display=swap');
    
    * { font-family: 'Pretendard', sans-serif; box-sizing: border-box; }
    .font-serif-kr { font-family: 'Noto Serif KR', serif; }
    
    .neo-shadow { box-shadow: 4px 4px 0px 0px rgba(0,0,0,1); }
    .neo-shadow-active:active { box-shadow: 0px 0px 0px 0px rgba(0,0,0,1); transform: translate(4px, 4px); }
    
    .marquee-container { overflow: hidden; white-space: nowrap; width: 100%; background: #000; color: #fff; padding: 8px 0; }
    .marquee-content { display: inline-block; animation: marquee 15s linear infinite; font-weight: 900; font-size: 0.7rem; letter-spacing: 0.1em; }
    @keyframes marquee { 0% { transform: translateX(0); } 100% { transform: translateX(-50%); } }
    
    @keyframes stamp { 0% { transform: scale(10) rotate(-30deg); opacity: 0; } 50% { transform: scale(0.8) rotate(-10deg); opacity: 1; } 100% { transform: scale(1) rotate(-15deg); opacity: 1; } }
    @keyframes roll-up { 0% { transform: translateY(100%); } 100% { transform: translateY(-300%); } }
    
    .animate-stamp { animation: stamp 0.6s cubic-bezier(0.25, 0.46, 0.45, 0.94) forwards; }
    .animate-roll { animation: roll-up 20s linear infinite; }
    
    .hide-scrollbar::-webkit-scrollbar { display: none; }
    .hide-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
  `;

  // --- 유령 아바타 (깔끔한 원형 처리) ---
  const GhostAvatar = ({ className }) => (
    <div className={`flex items-center justify-center bg-white border-2 border-black overflow-hidden ${className}`}>
      <img src="스크린샷 2026-04-17 101321.png" alt="" className="w-full h-full object-cover" />
    </div>
  );

  // --- 역할 선택 화면 ---
  if (!role && !showHostLogin) {
    return (
      <div className="max-w-md mx-auto min-h-[100dvh] relative overflow-hidden flex flex-col items-center justify-center p-6 text-black bg-[#E8FF00]">
        <style dangerouslySetInnerHTML={{ __html: globalStyle }} />
        <div className="absolute top-[-10%] left-[-10%] w-64 h-64 bg-[#FF1493] rounded-full mix-blend-multiply filter blur-3xl opacity-60"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-64 h-64 bg-[#4D9FFF] rounded-full mix-blend-multiply filter blur-3xl opacity-60"></div>
        <div className="relative z-10 w-full max-w-sm bg-white border-4 border-black p-8 neo-shadow flex flex-col items-center animate-in zoom-in-95">
          <div className="w-24 h-24 mb-6 rotate-[-6deg]"><GhostAvatar className="w-full h-full rounded-full" /></div>
          <h1 className="text-3xl font-black mb-6 text-center tracking-tighter">YOUNG WRITERS<br/>SELECT ROLE</h1>
          <button onClick={() => setShowHostLogin(true)} className="w-full bg-[#4D9FFF] text-white border-4 border-black py-5 font-black text-xl hover:bg-[#FF1493] mb-4 neo-shadow-active transition-all">👑 모임장 입장</button>
          <button onClick={() => setRole('member')} className="w-full bg-white text-black border-4 border-black py-5 font-black text-xl hover:bg-gray-100 neo-shadow-active transition-all">👤 모임원 입장</button>
        </div>
      </div>
    );
  }

  // --- 모임장 로그인 ---
  if (showHostLogin && !role) {
    return (
      <div className="max-w-md mx-auto min-h-[100dvh] relative flex flex-col items-center justify-center p-6 text-black bg-[#E8FF00]">
        <style dangerouslySetInnerHTML={{ __html: globalStyle }} />
        <div className="relative z-10 w-full max-w-sm bg-white border-4 border-black p-8 neo-shadow text-center">
          <h1 className="text-2xl font-black mb-6 text-[#FF1493] uppercase">Host Authentication</h1>
          <input type="password" placeholder="비밀번호: 늙작상" className="w-full bg-[#f4f4f5] border-4 border-black p-4 text-center font-black text-xl mb-6 outline-none focus:bg-white" value={hostPwd} onChange={(e) => setHostPwd(e.target.value)} />
          <button onClick={() => { if(hostPwd === '늙작상') { setRole('host'); setUserName('모임장'); setIsJoined(true); } else showToastMessage('틀렸습니다!'); }} className="w-full bg-black text-white border-4 border-black py-4 font-black neo-shadow-active">인증하기</button>
          <button onClick={() => setShowHostLogin(false)} className="mt-4 text-xs font-bold underline">뒤로가기</button>
        </div>
      </div>
    );
  }

  // --- 닉네임 입력 ---
  if (role === 'member' && !isJoined) {
    return (
      <div className="max-w-md mx-auto min-h-[100dvh] relative flex flex-col items-center justify-center p-6 text-black bg-[#E8FF00]">
        <style dangerouslySetInnerHTML={{ __html: globalStyle }} />
        <div className="relative z-10 w-full max-w-sm bg-white border-4 border-black p-8 neo-shadow text-center">
          <div className="w-20 h-20 mx-auto mb-4"><GhostAvatar className="w-full h-full rounded-full" /></div>
          <h1 className="text-2xl font-black mb-4">NICKNAME</h1>
          <input type="text" placeholder="닉네임을 입력하세요" className="w-full bg-[#f4f4f5] border-4 border-black p-4 font-black text-lg mb-6 outline-none" value={userName} onChange={(e) => setUserName(e.target.value)} />
          <button onClick={() => { if(userName) setIsJoined(true); }} className="w-full bg-black text-white border-4 border-black py-4 font-black neo-shadow-active">독서 모임 시작 🚀</button>
        </div>
      </div>
    );
  }

  // --- 메인 앱 레이아웃 ---
  return (
    <div className="max-w-md mx-auto min-h-[100dvh] relative overflow-hidden text-black bg-white border-x-4 border-black shadow-2xl flex flex-col">
      <style dangerouslySetInnerHTML={{ __html: globalStyle }} />
      {toast && <div className="fixed top-10 left-1/2 -translate-x-1/2 bg-[#E8FF00] border-4 border-black px-6 py-3 font-black z-[100] neo-shadow">{toast.message}</div>}
      
      {/* 삭제 모달 */}
      {reviewToDelete && (
        <div className="fixed inset-0 z-[100] bg-black/60 flex items-center justify-center p-6">
          <div className="bg-white border-4 border-black p-6 w-full max-w-sm text-center neo-shadow">
            <h3 className="text-xl font-black mb-6">리뷰를 삭제할까요?</h3>
            <div className="flex gap-2">
              <button onClick={() => setReviewToDelete(null)} className="flex-1 bg-gray-200 py-3 border-2 border-black font-black">취소</button>
              <button onClick={() => handleDeleteReview(reviewToDelete)} className="flex-1 bg-[#FF1493] text-white py-3 border-2 border-black font-black">삭제</button>
            </div>
          </div>
        </div>
      )}

      {/* 헤더 */}
      <header className="bg-[#f4f4f5] border-b-4 border-black relative pb-6 z-10 shrink-0">
        <div className="marquee-container border-b-4 border-black"><div className="marquee-content">YOUNG WRITERS AWARD 2026 ✦ 17TH EDITION ✦ READ & VOTE ✦</div></div>
        <div className="p-6 relative z-10 flex flex-col items-start">
          <div className="flex justify-between w-full mb-4">
            <div className="flex items-center gap-2">
              <span className="bg-black text-[#E8FF00] font-black px-2 py-1 text-xs border-2 border-black">2026</span>
              <div className="w-10 h-10 rounded-full border-2 border-black overflow-hidden bg-white"><GhostAvatar className="w-full h-full" /></div>
            </div>
            <button onClick={handleLogout} className="bg-black text-white p-2 border-2 border-black hover:bg-[#FF1493] transition-colors"><LogOut size={16} /></button>
          </div>
          <h1 className="font-serif-kr text-5xl text-[#FF1493] leading-tight mb-2 drop-shadow-[2px_2px_0px_rgba(0,0,0,1)]">젊은작가상</h1>
          <div className="font-bold text-[10px] bg-[#E8FF00] px-2 py-1 border-2 border-black uppercase">{userName} (JUDGE)</div>
        </div>
      </header>

      {/* 메인 섹션 */}
      <main className="flex-1 overflow-y-auto hide-scrollbar pb-32 bg-[#f4f4f5]">
        {activeTab === 'home' && (
          <div className="p-5 space-y-4">
            <h2 className="text-2xl font-black mb-4 flex items-center gap-2">01. WORKS <Zap size={20} fill="black"/></h2>
            {works.map((w, i) => (
              <div key={w.id} onClick={() => setSelectedWork(w)} className="bg-white border-4 border-black p-5 neo-shadow-active transition-all cursor-pointer relative overflow-hidden flex justify-between items-center group">
                <div>
                  <p className="font-bold text-xs text-[#FF1493] mb-1 uppercase tracking-widest">{w.author}</p>
                  <h3 className="text-xl font-black group-hover:text-[#4D9FFF] transition-colors">{w.title}</h3>
                </div>
                <ChevronRight size={24} />
              </div>
            ))}
          </div>
        )}

        {activeTab === 'vote' && (
          <div className="p-5 space-y-6">
            <h2 className="text-2xl font-black mb-4 flex items-center gap-2">02. SECRET VOTE <Award size={20} fill="black"/></h2>
            <div className="bg-white border-4 border-black p-6 neo-shadow">
              <h3 className="font-black text-lg mb-4 text-[#4D9FFF]">대상 (Grand Prize)</h3>
              <div className="space-y-2">
                {works.map(w => (
                  <label key={w.id} className={`flex items-center gap-3 p-3 border-2 border-black rounded-lg cursor-pointer transition-colors ${votes.grand === w.title ? 'bg-[#E8FF00]' : 'bg-[#f4f4f5]'}`}>
                    <input type="radio" name="g" className="hidden" checked={votes.grand === w.title} onChange={() => setVotes({...votes, grand: w.title})} />
                    <span className="font-bold text-sm">{w.title}</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="bg-white border-4 border-black p-6 neo-shadow">
              <h3 className="font-black text-lg mb-4 text-[#FF1493]">특별상 (Special Prize)</h3>
              <div className="space-y-2 mb-4">
                {works.map(w => (
                  <label key={w.id} className={`flex items-center gap-3 p-3 border-2 border-black rounded-lg cursor-pointer transition-colors ${votes.special === w.title ? 'bg-[#4D9FFF] text-white' : 'bg-[#f4f4f5]'}`}>
                    <input type="radio" name="s" className="hidden" checked={votes.special === w.title} onChange={() => setVotes({...votes, special: w.title})} />
                    <span className="font-bold text-sm">{w.title}</span>
                  </label>
                ))}
              </div>
              <input 
                type="text" 
                placeholder="어떤 이름의 상을 주고 싶나요?" 
                className="w-full p-4 bg-[#f4f4f5] border-4 border-black font-black text-sm outline-none focus:bg-white" 
                value={votes.specialName} 
                onChange={e => setVotes({...votes, specialName: e.target.value})} 
              />
            </div>
            {!isVoted ? (
              <button onClick={submitVote} className="w-full bg-black text-[#E8FF00] py-5 font-black text-2xl border-4 border-black neo-shadow-active">SUBMIT VOTE 🔒</button>
            ) : (
              <div className="bg-black text-white p-6 border-4 border-black text-center font-black">투표 완료! 결과를 기다려주세요 🏆</div>
            )}
          </div>
        )}

        {activeTab === 'community' && (
          <div className="p-5 space-y-4">
            <h2 className="text-2xl font-black mb-4 flex items-center gap-2">03. VIBES <MessageSquare size={20} fill="black"/></h2>
            {/* 필터 한 눈에 보기 (Wrap 처리) */}
            <div className="flex flex-wrap gap-2 mb-6">
              <button onClick={() => setVibesFilter('All')} className={`px-3 py-1.5 border-2 border-black font-black text-[10px] ${vibesFilter === 'All' ? 'bg-black text-white' : 'bg-white'}`}>ALL</button>
              {works.map(w => <button key={w.id} onClick={() => setVibesFilter(w.title)} className={`px-3 py-1.5 border-2 border-black font-black text-[10px] ${vibesFilter === w.title ? 'bg-[#FF1493] text-white' : 'bg-white'}`}>{w.title}</button>)}
            </div>
            <div className="space-y-4">
              {reviews.filter(r => vibesFilter === 'All' || r.work === vibesFilter).map(r => (
                <div key={r.id} className="bg-white border-4 border-black p-5 neo-shadow relative animate-in slide-in-from-left">
                  {role === 'host' && <button onClick={() => setReviewToDelete(r.id)} className="absolute -top-3 -left-3 bg-black text-white p-2 border-2 border-black rounded-full"><Trash2 size={12}/></button>}
                  <div className="flex justify-between items-center mb-3">
                    <span className="text-[10px] font-black bg-[#E8FF00] px-2 py-0.5 border-2 border-black">{r.work}</span>
                    <span className="text-[10px] font-bold text-gray-500">{r.author}</span>
                  </div>
                  <p className="font-black text-lg leading-snug">"{r.comment}"</p>
                  <div className="mt-4 flex justify-end">
                    <button onClick={() => handleLike(r.id, r.likes)} className="flex items-center gap-1 font-black text-sm text-[#FF1493]"><Heart size={16} fill={r.likes > 0 ? "#FF1493" : "none"} /> {r.likes || 0}</button>
                  </div>
                </div>
              ))}
            </div>
            <button onClick={() => setWritingReviewFor('any')} className="fixed bottom-28 right-6 bg-black text-white w-16 h-16 rounded-full border-4 border-black flex items-center justify-center neo-shadow-active z-40"><Edit2 size={24}/></button>
          </div>
        )}

        {activeTab === 'live' && (
          <div className="p-5 space-y-6">
            <h2 className="text-2xl font-black mb-4 flex items-center gap-2">04. LIVE STAGE <Tv size={20} fill="black"/></h2>
            <div className="bg-white border-4 border-black p-8 text-center neo-shadow">
               <div className="bg-white p-2 border-4 border-black inline-block mb-4 shadow-sm">
                <img src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${window.location.href}`} className="w-32 h-32" alt="App QR" />
               </div>
               <p className="font-black text-sm uppercase tracking-tighter">Invite Other Judges</p>
            </div>
            {role === 'host' && (
              <button onClick={() => setShowDashboard(true)} className="w-full bg-[#4D9FFF] py-5 border-4 border-black font-black text-xl neo-shadow-active flex items-center justify-center gap-3"><MonitorPlay/> BROADCAST RESULTS</button>
            )}
            <button onClick={() => setShowCert(true)} className="w-full bg-[#E8FF00] py-5 border-4 border-black font-black text-xl neo-shadow-active flex items-center justify-center gap-3"><Ticket/> VIEW MY CERTIFICATE</button>
          </div>
        )}
      </main>

      {/* 내비게이션 바 */}
      <nav className="fixed bottom-8 left-1/2 -translate-x-1/2 w-[90%] bg-black border-4 border-black rounded-full px-2 py-2 flex justify-between z-40 shadow-2xl">
        {[{id:'home',icon:Zap},{id:'vote',icon:Award},{id:'community',icon:MessageSquare},{id:'live',icon:Tv}].map(t => (
          <button key={t.id} onClick={() => setActiveTab(t.id)} className={`flex-1 flex justify-center py-3 rounded-full transition-all ${activeTab === t.id ? 'bg-[#E8FF00] text-black scale-105' : 'text-white'}`}>
            <t.icon size={22} fill={activeTab === t.id ? 'black' : 'none'} />
          </button>
        ))}
      </nav>

      {/* 작품 상세 모달 */}
      {selectedWork && (
        <div className="fixed inset-0 z-[60] flex items-end">
          <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={() => setSelectedWork(null)} />
          <div className="relative bg-white w-full rounded-t-3xl p-8 border-t-8 border-black animate-in slide-in-from-bottom duration-300">
            <div className="w-12 h-1.5 bg-black/20 rounded-full mx-auto mb-6" />
            <p className="text-[#FF1493] font-black mb-1 uppercase tracking-widest">{selectedWork.author}</p>
            <h2 className="text-4xl font-black mb-6 leading-tight break-keep">{selectedWork.title}</h2>
            <div className="bg-[#f4f4f5] border-4 border-black p-6 mb-8 relative">
              <Sparkles className="absolute -top-4 -left-4 text-[#E8FF00] drop-shadow-md" size={32} fill="#E8FF00"/>
              <p className="font-bold text-gray-800 text-lg italic leading-relaxed">"{selectedWork.reviewQuote}"</p>
              <p className="text-right text-xs font-black mt-4 border-t-2 border-black/10 pt-2">- {selectedWork.reviewer}</p>
            </div>
            <button onClick={() => { setWritingReviewFor(selectedWork); setSelectedWork(null); }} className="w-full bg-black text-[#E8FF00] py-5 font-black text-2xl border-4 border-black neo-shadow-active">WRITE REVIEW ✍️</button>
          </div>
        </div>
      )}

      {/* 실시간 시상식 대시보드 */}
      {showDashboard && (
        <div className="fixed inset-0 z-[100] bg-black flex flex-col items-center justify-center text-white p-6 cursor-pointer" onClick={() => setShowDashboard(false)}>
           <div className="absolute inset-0 bg-cover bg-center opacity-40 mix-blend-color-dodge" style={{ backgroundImage: 'url("image_e9c84e.jpg")' }}></div>
           <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-black opacity-90"></div>
           <div className="relative z-10 text-center w-full max-w-sm">
             <Sparkles size={80} className="mx-auto mb-8 text-[#FFD700] animate-pulse" fill="#FFD700" />
             <h1 className="text-3xl font-serif-kr font-black mb-2 text-[#FFD700] tracking-widest uppercase opacity-80">2026 17TH AWARD</h1>
             <h1 className="text-5xl font-serif-kr font-black mb-12 text-[#FFD700] leading-tight">THE GRAND PRIZE</h1>
             
             <div className="bg-white border-8 border-[#FFD700] p-10 neo-shadow relative animate-in zoom-in duration-500">
                <h2 className="text-5xl font-black text-black leading-tight break-keep">{calculateGrandWinner()}</h2>
                <div className="absolute -bottom-10 -right-10 w-32 h-32 bg-[#FF1493] border-4 border-black rounded-full flex items-center justify-center rotate-12 animate-stamp shadow-2xl">
                  <span className="font-black text-white text-center leading-none">GRAND<br/>SELECTION</span>
                </div>
             </div>
             
             <div className="mt-20 overflow-hidden h-32 w-full relative">
                <div className="animate-roll flex flex-col gap-6 text-center">
                  {reviews.slice(0,10).map((r, i) => (
                    <div key={i} className="bg-black/40 border-2 border-white/20 p-3">
                        <p className="text-white font-bold italic text-lg opacity-90">"{r.comment}"</p>
                        <p className="text-[#E8FF00] font-black text-xs mt-2">- {r.author}</p>
                    </div>
                  ))}
                </div>
             </div>
           </div>
           <div className="absolute bottom-10 text-gray-500 font-bold uppercase tracking-widest text-xs animate-pulse">Touch to close</div>
        </div>
      )}

      {/* 위촉장 모달 */}
      {showCert && (
        <div className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-md flex items-center justify-center p-6" onClick={() => setShowCert(false)}>
          <div className="bg-[#E8FF00] border-8 border-black p-10 neo-shadow w-full max-w-sm text-center relative animate-in slide-in-from-bottom" onClick={e => e.stopPropagation()}>
            <div className="absolute -top-12 left-1/2 -translate-x-1/2 w-24 h-24 rotate-[-10deg]"><GhostAvatar className="w-full h-full rounded-full border-4 shadow-xl" /></div>
            <h2 className="text-3xl font-black border-b-4 border-black pb-4 mb-8 mt-10 uppercase tracking-tighter">Official Judge</h2>
            <div className="space-y-6 text-left font-black text-xl">
              <div className="flex justify-between border-b-4 border-black pb-1"><span>NAME</span><span className="text-[#FF1493]">{userName}</span></div>
              <div className="border-b-4 border-black pb-2">
                <p className="text-[10px] uppercase text-black/50 mb-1">Grand Prize Selection</p>
                <p className="truncate">{votes.grand || 'NOT VOTED'}</p>
              </div>
              <div className="border-b-4 border-black pb-2 bg-black text-white p-3 rotate-1">
                <p className="text-[10px] uppercase text-[#E8FF00] mb-1 font-black">{votes.specialName || 'SPECIAL PRIZE'}</p>
                <p className="truncate">{votes.special || 'NOT VOTED'}</p>
              </div>
            </div>
            <div className="mt-12 flex justify-center h-10 gap-1 opacity-30">
              {[...Array(25)].map((_, i) => <div key={i} className="bg-black w-1.5 h-full" style={{ height: `${Math.random()*100}%` }}></div>)}
            </div>
            <button className="mt-8 bg-black text-[#E8FF00] w-full py-5 font-black text-xl neo-shadow-active" onClick={() => showToastMessage('이미지 저장은 스크린샷을 이용해 주세요! 📸')}>SAVE TO PHOTO 📸</button>
          </div>
        </div>
      )}

      {/* 리뷰 작성 모달 */}
      {writingReviewFor && (
        <div className="fixed inset-0 z-[110] bg-black/90 backdrop-blur-sm flex items-end">
          <div className="relative bg-white w-full p-8 border-t-8 border-black rounded-t-[40px] animate-in slide-in-from-bottom">
            <div className="flex justify-between items-center mb-8">
              <h2 className="text-4xl font-black uppercase italic tracking-tighter">Your Review</h2>
              <button onClick={() => setWritingReviewFor(null)} className="p-3 border-4 border-black rounded-full bg-[#E8FF00] neo-shadow-active"><X size={24}/></button>
            </div>
            <div className="mb-6">
                <span className="text-[10px] font-black bg-black text-white px-2 py-1 mb-2 inline-block">TARGET WORK</span>
                <p className="text-2xl font-black text-[#4D9FFF]">{writingReviewFor === 'any' ? '전체 토론 참여' : writingReviewFor.title}</p>
            </div>
            <textarea 
              className="w-full h-48 bg-[#f4f4f5] border-8 border-black p-6 font-black text-xl outline-none focus:bg-white transition-all placeholder:text-black/20" 
              placeholder="심사위원님의 솔직한 감상을 남겨주세요..." 
              id="revText"
            ></textarea>
            <button 
              onClick={() => submitReview(writingReviewFor === 'any' ? works[0].title : writingReviewFor.title, document.getElementById('revText').value)} 
              className="w-full bg-black text-[#E8FF00] py-6 mt-8 font-black text-3xl border-4 border-black neo-shadow-active"
            >
              UPLOAD FEED 🚀
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
