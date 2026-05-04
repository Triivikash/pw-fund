import { useState, useEffect, useRef, useCallback } from "react";
import { isFirebaseConfigured, adminPhone, requestOtp, logout, onAuthChange, getAppData, saveAppData } from "./firebase";

/* ─── CONSTANTS ─────────────────────────────────────────────── */
const AMOUNT_DEFAULT = 200;
const DEFAULT_UPI_ID = "triivikash@7-1okaxis";
const DEFAULT_UPI_NAME = "Trivikash";
const SK = {
  members:  "tfund_v5_members",
  payments: "tfund_v5_payments",
  upi:      "tfund_v5_upi",
  settings: "tfund_v5_settings",
  history:  "tfund_v5_history",
};

const GRAD_COLORS = [
  ["#D4AF5C","#8B6914"], ["#C084FC","#7C3AED"], ["#34D399","#059669"],
  ["#F472B6","#BE185D"], ["#60A5FA","#2563EB"], ["#FB923C","#C2410C"],
  ["#A78BFA","#6D28D9"], ["#4ADE80","#15803D"], ["#F87171","#B91C1C"],
  ["#38BDF8","#0369A1"], ["#FBBF24","#B45309"], ["#E879F9","#A21CAF"],
];

const DEFAULT_MEMBERS = [
  { id:"m1",  name:"Aarav Sharma",    phone:"" },
  { id:"m2",  name:"Priya Singh",     phone:"" },
  { id:"m3",  name:"Rohan Mehta",     phone:"" },
  { id:"m4",  name:"Neha Patel",      phone:"" },
  { id:"m5",  name:"Arjun Verma",     phone:"" },
  { id:"m6",  name:"Kavya Nair",      phone:"" },
  { id:"m7",  name:"Siddharth Joshi", phone:"" },
  { id:"m8",  name:"Ananya Gupta",    phone:"" },
  { id:"m9",  name:"Vikram Rao",      phone:"" },
  { id:"m10", name:"Pooja Iyer",      phone:"" },
  { id:"m11", name:"Rahul Chauhan",   phone:"" },
  { id:"m12", name:"Sneha Reddy",     phone:"" },
];

/* ─── UTILS ─────────────────────────────────────────────────── */
const mKey   = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}`;
const mLabel = k => { const [y,m]=k.split("-"); return new Date(+y,+m-1,1).toLocaleString("en-IN",{month:"long",year:"numeric"}); };
const ini    = n => n.trim().split(" ").map(w=>w[0]||"").slice(0,2).join("").toUpperCase()||"?";
const ph9    = p => p.replace(/\D/g,"").replace(/^0+/,"").replace(/^91/,"");
const rupee  = n => `₹${Number(n).toLocaleString("en-IN")}`;
const today  = () => new Date().toLocaleDateString("en-IN");
const uid    = () => "m"+Date.now()+Math.random().toString(36).slice(2,6);

/* ─── STORAGE ───────────────────────────────────────────────── */
const sGet = async k => { try { const r=await window.storage.get(k); return r?JSON.parse(r.value):null; } catch { return null; } };
const sSet = async (k,v) => { try { await window.storage.set(k,JSON.stringify(v)); } catch {} };
const sDel = async k => { try { await window.storage.delete(k); } catch {} };

/* ─── GLOBAL STYLES ─────────────────────────────────────────── */
function useGlobalStyles() {
  useEffect(() => {
    const id = "tfund-styles-v5";
    if (document.getElementById(id)) return;
    const s = document.createElement("style");
    s.id = id;
    s.textContent = `
      @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;500;600;700&family=DM+Sans:wght@300;400;500;600&family=DM+Mono:wght@400;500&display=swap');
      @keyframes fadeUp  { from{opacity:0;transform:translateY(16px)} to{opacity:1;transform:translateY(0)} }
      @keyframes fadeIn  { from{opacity:0} to{opacity:1} }
      @keyframes spin    { to{transform:rotate(360deg)} }
      @keyframes pulse   { 0%,100%{opacity:1}50%{opacity:.4} }
      @keyframes glow    { 0%,100%{box-shadow:0 0 12px #D4AF5C33}50%{box-shadow:0 0 28px #D4AF5C77} }
      @keyframes shake   { 0%,100%{transform:translateX(0)}25%{transform:translateX(-4px)}75%{transform:translateX(4px)} }
      .fade-up  { animation:fadeUp  .4s cubic-bezier(.22,1,.36,1) both }
      .fade-in  { animation:fadeIn  .3s ease both }
      .s1{animation-delay:.04s}.s2{animation-delay:.08s}.s3{animation-delay:.12s}
      .s4{animation-delay:.16s}.s5{animation-delay:.20s}.s6{animation-delay:.24s}
      *{box-sizing:border-box;margin:0;padding:0}
      body{background:#09090E;color:#F0EAD6;font-family:'DM Sans',sans-serif;overflow:hidden;height:100vh}
      ::-webkit-scrollbar{width:3px}::-webkit-scrollbar-thumb{background:#2A2A3A;border-radius:99px}
      input,textarea,select{font-family:'DM Sans',sans-serif}
      input[type=number]::-webkit-inner-spin-button{-webkit-appearance:none}
    `;
    document.head.appendChild(s);
  }, []);
}

/* ─── QR CANVAS ─────────────────────────────────────────────── */
function QRCanvas({ value, size=180 }) {
  const ref = useRef();
  useEffect(() => {
    if (!ref.current || !value) return;
    import("https://esm.sh/qrcode@1.5.3").then(mod => {
      const QR = mod.default||mod;
      QR.toCanvas(ref.current, value, { width:size, margin:2, color:{dark:"#09090E",light:"#F0EAD6"} }, ()=>{});
    }).catch(()=>{});
  }, [value, size]);
  return <canvas ref={ref} width={size} height={size} style={{borderRadius:12,display:"block"}} />;
}

/* ─── AVATAR ─────────────────────────────────────────────────── */
function Avatar({ name, idx, size=44, paid=false }) {
  const [c1,c2] = GRAD_COLORS[idx % GRAD_COLORS.length];
  return (
    <div style={{
      width:size, height:size, borderRadius:"50%", flexShrink:0,
      background: paid?"linear-gradient(135deg,#4ADE80,#16A34A)":`linear-gradient(135deg,${c1},${c2})`,
      display:"flex", alignItems:"center", justifyContent:"center",
      fontSize:size*0.34, fontWeight:600, color:"#fff",
      boxShadow: paid?"0 0 0 2px #4ADE8055":`0 0 0 1.5px ${c1}44`,
      transition:"all .3s ease", letterSpacing:.5,
    }}>
      {paid ? "✓" : ini(name)}
    </div>
  );
}

/* ─── TOAST ──────────────────────────────────────────────────── */
function Toast({ msg, type="success" }) {
  const col = {success:"#4ADE80",error:"#F87171",info:"#D4AF5C",wa:"#25D366",warn:"#FBBF24"};
  const c = col[type]||col.info;
  return (
    <div className="fade-up" style={{
      position:"fixed", bottom:28, left:"50%", transform:"translateX(-50%)",
      background:"#16161E", border:`1px solid ${c}44`, borderLeft:`3px solid ${c}`,
      borderRadius:10, padding:"11px 20px", fontSize:13, fontWeight:500,
      color:"#F0EAD6", zIndex:9999, whiteSpace:"nowrap",
      boxShadow:"0 8px 32px #00000088", backdropFilter:"blur(12px)",
    }}>{msg}</div>
  );
}

/* ─── CONFIRM DIALOG ─────────────────────────────────────────── */
function ConfirmDialog({ title, desc, confirmLabel, confirmColor="#F87171", onConfirm, onCancel }) {
  return (
    <div style={{position:"fixed",inset:0,background:"#00000099",zIndex:2000,display:"flex",alignItems:"center",justifyContent:"center",backdropFilter:"blur(6px)"}}>
      <div className="fade-up" style={{background:"#13131A",border:"1px solid #2A2A3A",borderRadius:16,padding:"28px",width:"100%",maxWidth:380,boxShadow:"0 24px 64px #000000CC"}}>
        <p style={{fontSize:18,fontWeight:600,fontFamily:"'Cormorant Garamond',serif",marginBottom:8}}>{title}</p>
        <p style={{fontSize:13,color:"#8A8A9A",lineHeight:1.6,marginBottom:24}}>{desc}</p>
        <div style={{display:"flex",gap:10,justifyContent:"flex-end"}}>
          <button onClick={onCancel} style={{...btnStyle("dark")}}>Cancel</button>
          <button onClick={onConfirm} style={{...btnStyle("ghost"),color:confirmColor,borderColor:confirmColor+"44"}}>{confirmLabel}</button>
        </div>
      </div>
    </div>
  );
}

/* ─── SHARED BUTTON STYLE ────────────────────────────────────── */
function btnStyle(variant="gold") {
  const v = {
    gold:   {background:"linear-gradient(135deg,#D4AF5C,#9A7A2C)",color:"#09090E",border:"none"},
    ghost:  {background:"transparent",color:"#D4AF5C",border:"1px solid #D4AF5C44"},
    wa:     {background:"linear-gradient(135deg,#25D366,#128C7E)",color:"#fff",border:"none"},
    danger: {background:"#1A0A0A",color:"#F87171",border:"1px solid #F8717144"},
    dark:   {background:"#1C1C26",color:"#C8C0A8",border:"1px solid #2A2A3A"},
    red:    {background:"linear-gradient(135deg,#F87171,#B91C1C)",color:"#fff",border:"none"},
  };
  return {...(v[variant]||v.dark), fontSize:12, fontWeight:600, padding:"8px 16px",
          borderRadius:8, cursor:"pointer", transition:"all .2s",
          fontFamily:"'DM Sans',sans-serif", display:"inline-flex", alignItems:"center", gap:6};
}

/* ─── STAT CARD ──────────────────────────────────────────────── */
function StatCard({ label, value, sub, color="#D4AF5C", delay=0 }) {
  return (
    <div className="fade-up" style={{animationDelay:`${delay}s`,
      background:"linear-gradient(135deg,#13131A,#0F0F16)",
      border:"1px solid #1E1E2A", borderRadius:14, padding:"16px 20px", position:"relative", overflow:"hidden"}}>
      <div style={{position:"absolute",top:0,right:0,width:56,height:56,
        background:`radial-gradient(circle,${color}18 0%,transparent 70%)`,borderRadius:"0 14px 0 56px"}}/>
      <p style={{fontSize:10,textTransform:"uppercase",letterSpacing:".1em",color:"#5A5A72",marginBottom:5}}>{label}</p>
      <p style={{fontSize:22,fontWeight:700,color,fontFamily:"'Cormorant Garamond',serif",letterSpacing:"-0.5px"}}>{value}</p>
      {sub && <p style={{fontSize:11,color:"#5A5A72",marginTop:3}}>{sub}</p>}
    </div>
  );
}

/* ─── PROGRESS RING ──────────────────────────────────────────── */
function Ring({ pct, size=80, stroke=6, color="#D4AF5C" }) {
  const r=(size-stroke)/2, circ=2*Math.PI*r, off=circ-(pct/100)*circ;
  return (
    <svg width={size} height={size} style={{transform:"rotate(-90deg)"}}>
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="#1E1E2A" strokeWidth={stroke}/>
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color} strokeWidth={stroke}
        strokeDasharray={circ} strokeDashoffset={off} strokeLinecap="round"
        style={{transition:"stroke-dashoffset .6s cubic-bezier(.22,1,.36,1)"}}/>
    </svg>
  );
}

/* ─── PILL ───────────────────────────────────────────────────── */
function Pill({ children, color="#D4AF5C" }) {
  return (
    <span style={{fontSize:10,fontWeight:600,padding:"2px 9px",background:`${color}18`,
      color,borderRadius:99,border:`1px solid ${color}33`,letterSpacing:".04em",textTransform:"uppercase",flexShrink:0}}>
      {children}
    </span>
  );
}

/* ══════════════════════════════════════════════════════════════ */
/*  MAIN APP                                                       */
/* ══════════════════════════════════════════════════════════════ */
export default function App() {
  useGlobalStyles();

  const [members,   setMembers]   = useState(DEFAULT_MEMBERS);
  const [payments,  setPayments]  = useState({});
  const [history,   setHistory]   = useState([]);
  const [upiId,     setUpiId]     = useState(DEFAULT_UPI_ID);
  const [upiName,   setUpiName]   = useState(DEFAULT_UPI_NAME);
  const [amount,    setAmount]    = useState(AMOUNT_DEFAULT);
  const [month,     setMonth]     = useState(mKey(new Date()));
  const [tab,       setTab]       = useState("dashboard");
  const [loaded,    setLoaded]    = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [user,      setUser]      = useState(null);
  const [phone,     setPhone]     = useState("");
  const [otp,       setOtp]       = useState("");
  const [confirmationResult, setConfirmationResult] = useState(null);
  const [firebaseError, setFirebaseError] = useState("");
  const [toast,     setToast]     = useState(null);
  const [sent,      setSent]      = useState(new Set());
  const [modal,     setModal]     = useState(null);
  const [modalData, setModalData] = useState(null);
  const [confirm,   setConfirm]   = useState(null);
  const [hFilter,   setHFilter]   = useState("");
  const [hMonth,    setHMonth]    = useState("all");

  const userPhone = user?.phoneNumber?.replace(/\D/g,"") || "";
  const isAdmin = Boolean(user && adminPhone && userPhone === adminPhone);
  const canEdit = isAdmin;

  /* LOAD */
  useEffect(() => {
    if (!isFirebaseConfigured) {
      setFirebaseError("Firebase is not configured. Set VITE_FIREBASE_* values in environment variables.");
      setLoaded(true);
      setAuthLoading(false);
      return;
    }

    const unsubscribe = onAuthChange(async u => {
      setUser(u);
      if (!u) {
        setLoaded(true);
        setAuthLoading(false);
        return;
      }

      const data = await getAppData();
      if (data) {
        setMembers(data.members?.length?data.members:DEFAULT_MEMBERS);
        setPayments(data.payments||{});
        setHistory(data.history||[]);
        setUpiId(data.upi?.id||DEFAULT_UPI_ID);
        setUpiName(data.upi?.name||DEFAULT_UPI_NAME);
        setAmount(data.settings?.amount||AMOUNT_DEFAULT);
      } else {
        await saveAppData({
          members: DEFAULT_MEMBERS,
          payments: {},
          history: [],
          upi: { id: DEFAULT_UPI_ID, name: DEFAULT_UPI_NAME },
          settings: { amount: AMOUNT_DEFAULT },
        });
        setMembers(DEFAULT_MEMBERS);
        setPayments({});
        setHistory([]);
        setUpiId(DEFAULT_UPI_ID);
        setUpiName(DEFAULT_UPI_NAME);
        setAmount(AMOUNT_DEFAULT);
      }
      setLoaded(true);
      setAuthLoading(false);
    });

    return () => unsubscribe();
  }, []);

  /* 1st-of-month browser alert */
  useEffect(() => {
    const d = new Date();
    if (d.getDate()<=7 && Notification.permission==="granted") {
      new Notification("👥 PW Fund Reminder",{body:`Collect ${rupee(amount)} from your team for ${mLabel(mKey(d))}.`});
    }
  }, []);

  const persist = useCallback(async (m,p,u,un,amt,h) => {
    if (isFirebaseConfigured) {
      await saveAppData({
        members: m,
        payments: p,
        upi: { id: u, name: un },
        settings: { amount: amt },
        history: h,
      });
      return;
    }

    await Promise.all([
      sSet(SK.members,  m),
      sSet(SK.payments, p),
      sSet(SK.upi,      {id:u,name:un}),
      sSet(SK.settings, {amount:amt}),
      sSet(SK.history,  h),
    ]);
  }, []);

  const showToast = (msg, type="success", dur=2800) => {
    setToast({msg,type});
    setTimeout(()=>setToast(null),dur);
  };

  const sendOtp = async () => {
    const p = ph9(phone);
    if (p.length !== 10) { showToast("Enter a valid 10-digit phone number","error"); return; }
    if (!isFirebaseConfigured) { showToast("Firebase is not configured","error"); return; }
    try {
      const result = await requestOtp(`+91${p}`);
      setConfirmationResult(result);
      showToast(`OTP sent to +91 ${p}`,"success");
    } catch (err) {
      console.error(err);
      showToast("Failed to send OTP. Check SMS setup in Firebase.","error");
    }
  };

  const verifyOtp = async () => {
    if (!confirmationResult) { showToast("Please request OTP first","error"); return; }
    if (otp.trim().length === 0) { showToast("Enter the OTP code","error"); return; }
    try {
      await confirmationResult.confirm(otp.trim());
      setOtp("");
      setConfirmationResult(null);
      setPhone("");
      showToast("Signed in successfully","success");
    } catch (err) {
      console.error(err);
      showToast("Invalid OTP, please try again","error");
    }
  };

  const signOutUser = async () => {
    try {
      await logout();
      setUser(null);
      setLoaded(false);
      setAuthLoading(false);
      setConfirmationResult(null);
      setPhone("");
      setOtp("");
      showToast("Signed out","info");
    } catch (err) {
      console.error(err);
      showToast("Sign out failed","error");
    }
  };

  /* ─── DERIVED ───────────────────────────────────────────────── */
  const isPaid   = id => !!payments[`${month}::${id}`];
  const paidOn   = id => payments[`${month}::${id}`]?.date||"";
  const paidList = members.filter(m=>isPaid(m.id));
  const pendList = members.filter(m=>!isPaid(m.id));
  const collected= paidList.length*amount;
  const total    = members.length*amount;
  const pct      = members.length ? Math.round((paidList.length/members.length)*100) : 0;

  /* UPI deep link — universal intent that opens GPay / PhonePe / Paytm */
  const upiDeepLink = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(upiName)}&am=${amount}&cu=INR&tn=${encodeURIComponent("PW Fund "+mLabel(month))}`;
  const upiQrValue  = upiDeepLink;

  /* ─── WHATSAPP MESSAGE (with clickable UPI link) ────────────── */
  const buildMsg = m => {
    const fn = m.name.split(" ")[0];
    return (
`Hi ${fn}! 👋

*PW Fund – ${mLabel(month)}*
Please pay *${rupee(amount)}* for this month's PW fund.

💳 *Pay instantly — tap the link below:*
${upiDeepLink}

_(Opens GPay / PhonePe / Paytm automatically with ₹${amount} pre-filled)_

Or pay manually via UPI ID:
*${upiId}*

Please confirm once done. Thanks! 🙏`
    );
  };

  /* ─── WHATSAPP OPEN ─────────────────────────────────────────── */
  const waLink = m => {
    const ph = ph9(m.phone);
    if (!ph || ph.length!==10) return null;
    return `https://wa.me/91${ph}?text=${encodeURIComponent(buildMsg(m))}`;
  };

  const sendWA = m => {
    const link = waLink(m);
    if (!link) { showToast("Add phone number first","error"); return; }
    window.open(link,"_blank");
    setSent(s=>new Set([...s,m.id]));
    showToast(`WhatsApp opened for ${m.name.split(" ")[0]} 💬`,"wa");
  };

  const sendAll = () => {
    const toSend = pendList.filter(m=>ph9(m.phone).length===10);
    if (!toSend.length) { showToast("No valid phone numbers in pending list","error"); return; }
    toSend.forEach((m,i) => setTimeout(()=>sendWA(m), i*1100));
    showToast(`Opening WhatsApp for ${toSend.length} members…`,"wa",4000);
  };

  /* ─── MARK PAID / UNPAID ────────────────────────────────────── */
  const togglePaid = (id, name) => {
    if (!canEdit) { showToast("Admin only","error"); return; }
    const k = `${month}::${id}`;
    const np = {...payments};
    const nh = [...history];
    if (np[k]) {
      delete np[k];
      showToast(`${name.split(" ")[0]} marked unpaid`,"error");
    } else {
      np[k] = {date:today(), amount};
      nh.unshift({id:uid(), member:name, memberId:id, month, amount, date:today(), note:"Manual"});
      if (nh.length>500) nh.splice(500);
      setHistory(nh);
      showToast(`${name.split(" ")[0]} marked paid ✓`,"success");
    }
    setPayments(np);
    persist(members,np,upiId,upiName,amount,nh);
  };

  /* ─── MEMBER OPS ────────────────────────────────────────────── */
  const addMember = (name, phone) => {
    if (!canEdit) { showToast("Admin only","error"); return; }
    const m = {id:uid(), name:name.trim(), phone:phone.trim()};
    const nm = [...members,m];
    setMembers(nm); persist(nm,payments,upiId,upiName,amount,history);
    showToast(`${name} added`); setModal(null);
  };
  const editMember = (id, name, phone) => {
    if (!canEdit) { showToast("Admin only","error"); return; }
    const nm = members.map(m=>m.id===id?{...m,name:name.trim(),phone:phone.trim()}:m);
    setMembers(nm); persist(nm,payments,upiId,upiName,amount,history);
    showToast("Member updated"); setModal(null);
  };
  const removeMember = (id, name) => {
    if (!canEdit) { showToast("Admin only","error"); return; }
    const nm = members.filter(m=>m.id!==id);
    setMembers(nm); persist(nm,payments,upiId,upiName,amount,history);
    showToast(`${name} removed`,"error"); setModal(null); setConfirm(null);
  };

  /* ─── SETTINGS ──────────────────────────────────────────────── */
  const saveSettings = (id,name,amt) => {
    if (!canEdit) { showToast("Admin only","error"); return; }
    const a = Number(amt)||AMOUNT_DEFAULT;
    setUpiId(id); setUpiName(name); setAmount(a);
    persist(members,payments,id,name,a,history);
    showToast("Settings saved ✓"); setModal(null);
  };

  /* ─── CLEAR HISTORY ─────────────────────────────────────────── */
  const clearHistory = () => {
    if (!canEdit) { showToast("Admin only","error"); return; }
    setHistory([]);
    persist(members,payments,upiId,upiName,amount,[]);
    setConfirm(null);
    showToast("History cleared","warn");
  };

  /* ─── CLEAR MONTH PAYMENTS ──────────────────────────────────── */
  const clearMonthPayments = (mo) => {
    if (!canEdit) { showToast("Admin only","error"); return; }
    const np = Object.fromEntries(Object.entries(payments).filter(([k])=>!k.startsWith(mo+"::")));
    const nh = history.filter(h=>h.month!==mo);
    setPayments(np); setHistory(nh);
    persist(members,np,upiId,upiName,amount,nh);
    setConfirm(null);
    showToast(`${mLabel(mo)} payments cleared`,`warn`);
  };

  /* ─── MONTH NAV ─────────────────────────────────────────────── */
  const shiftMonth = dir => {
    const [y,mo]=month.split("-").map(Number);
    setMonth(mKey(new Date(y,mo-1+dir,1)));
    setSent(new Set());
  };

  /* ─── HISTORY FILTER ────────────────────────────────────────── */
  const allMonths = [...new Set(history.map(h=>h.month))].sort((a,b)=>b.localeCompare(a));
  const filteredHistory = history.filter(h => {
    const matchMonth = hMonth==="all" || h.month===hMonth;
    const matchName  = !hFilter || h.member.toLowerCase().includes(hFilter.toLowerCase());
    return matchMonth && matchName;
  });
  const totalAll = history.reduce((s,h)=>s+(h.amount||0),0);

  /* ─── INPUT STYLE ───────────────────────────────────────────── */
  const inp = {width:"100%",background:"#0F0F16",border:"1px solid #1E1E2A",
               borderRadius:8,padding:"10px 14px",fontSize:13,color:"#F0EAD6",outline:"none"};

  /* ─── LOADING / AUTH ───────────────────────────────────────────────── */
  if (!loaded || authLoading) return (
    <div style={{height:"100vh",display:"flex",alignItems:"center",justifyContent:"center",
      background:"#09090E",flexDirection:"column",gap:14}}>
      <div style={{width:36,height:36,border:"2px solid #D4AF5C44",borderTop:"2px solid #D4AF5C",
        borderRadius:"50%",animation:"spin 1s linear infinite"}}/>
      <p style={{color:"#5A5A72",fontSize:13,fontFamily:"'DM Sans',sans-serif"}}>{authLoading?"Checking authentication…":"Loading your vault…"}</p>
    </div>
  );

  if (!isFirebaseConfigured) return (
    <div style={{height:"100vh",display:"flex",alignItems:"center",justifyContent:"center",
      background:"#09090E",flexDirection:"column",gap:14,padding:24,textAlign:"center"}}>
      <p style={{fontSize:20,color:"#D4AF5C",fontWeight:700,marginBottom:8}}>Firebase not configured</p>
      <p style={{fontSize:14,color:"#C8C0A8",maxWidth:420,lineHeight:1.6}}>
        PW Fund requires Firebase environment variables to be set before authentication and Firestore access will work.
        Add them in <code style={{color:"#D4AF5C"}}>.env</code> or in Vercel environment settings.
      </p>
      <div style={{marginTop:18,textAlign:"left",maxWidth:420}}>
        <p style={{fontSize:12,color:"#5A5A72",marginBottom:6}}><strong>Required variables</strong></p>
        <pre style={{fontSize:12,color:"#C8C0A8",background:"#0F0F16",border:"1px solid #1E1E2A",borderRadius:10,padding:12,whiteSpace:"pre-wrap"}}>
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
VITE_ADMIN_PHONE=+911234567890
        </pre>
      </div>
    </div>
  );

  if (!user) return (
    <div style={{minHeight:"100vh",display:"flex",alignItems:"center",justifyContent:"center",
      background:"#09090E",padding:24}}>
      <div style={{width:"100%",maxWidth:420,background:"#13131A",border:"1px solid #1E1E2A",borderRadius:16,padding:28,boxShadow:"0 24px 64px #000000CC"}}>
        <p style={{fontSize:20,fontWeight:700,color:"#D4AF5C",marginBottom:6}}>Sign in to PW Fund</p>
        <p style={{fontSize:13,color:"#C8C0A8",marginBottom:18}}>Use phone authentication to access the app. Admin edit controls are only enabled for your number.</p>
        <div style={{marginBottom:14}}>
          <label style={{fontSize:11,color:"#5A5A72",display:"block",marginBottom:6,textTransform:"uppercase",letterSpacing:".08em"}}>Phone number</label>
          <input value={phone} onChange={e=>setPhone(e.target.value)} placeholder="10-digit mobile number" type="tel"
            style={{width:"100%",background:"#0F0F16",border:"1px solid #1E1E2A",borderRadius:8,padding:"10px 14px",fontSize:13,color:"#F0EAD6",outline:"none"}}/>
        </div>
        {confirmationResult && (
          <div style={{marginBottom:14}}>
            <label style={{fontSize:11,color:"#5A5A72",display:"block",marginBottom:6,textTransform:"uppercase",letterSpacing:".08em"}}>OTP code</label>
            <input value={otp} onChange={e=>setOtp(e.target.value)} placeholder="Enter OTP" type="tel"
              style={{width:"100%",background:"#0F0F16",border:"1px solid #1E1E2A",borderRadius:8,padding:"10px 14px",fontSize:13,color:"#F0EAD6",outline:"none"}}/>
          </div>
        )}
        <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
          {!confirmationResult ? (
            <button style={btnStyle("gold")} onClick={sendOtp}>Send OTP</button>
          ) : (
            <button style={btnStyle("gold")} onClick={verifyOtp}>Verify OTP</button>
          )}
          <button style={btnStyle("dark")} onClick={()=>{setPhone("");setOtp("");setConfirmationResult(null);}}>Reset</button>
        </div>
        <div id="recaptcha-container" style={{marginTop:16}} />
      </div>
    </div>
  );

  /* ══ TABS ══════════════════════════════════════════════════════ */

  /* ── DASHBOARD ── */
  const Dashboard = () => (
    <div className="fade-in">
      {/* Stats */}
      <div style={{display:"grid",gridTemplateColumns:"auto 1fr 1fr 1fr",gap:12,marginBottom:18}}>
        <div className="fade-up" style={{background:"linear-gradient(135deg,#13131A,#0F0F16)",
          border:"1px solid #1E1E2A",borderRadius:14,padding:"14px 18px",
          display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:5,minWidth:106}}>
          <div style={{position:"relative"}}>
            <Ring pct={pct} size={78}/>
            <div style={{position:"absolute",inset:0,display:"flex",alignItems:"center",
              justifyContent:"center",flexDirection:"column"}}>
              <span style={{fontSize:15,fontWeight:700,color:"#D4AF5C",fontFamily:"'Cormorant Garamond',serif"}}>{pct}%</span>
            </div>
          </div>
          <span style={{fontSize:10,color:"#5A5A72",textTransform:"uppercase",letterSpacing:".08em"}}>paid</span>
        </div>
        <StatCard label="Collected"   value={rupee(collected)}        sub={`${paidList.length}/${members.length} paid`}    color="#D4AF5C" delay={.05}/>
        <StatCard label="Pending"     value={rupee(total-collected)}  sub={`${pendList.length} member${pendList.length!==1?"s":""}`} color="#F87171" delay={.10}/>
        <StatCard label="Monthly Pool"value={rupee(total)}            sub={`${rupee(amount)} × ${members.length}`}         color="#60A5FA" delay={.15}/>
      </div>

      {/* Actions */}
      <div className="fade-up s3" style={{display:"flex",gap:8,marginBottom:18,flexWrap:"wrap"}}>
        <button style={btnStyle("wa")} onClick={sendAll}>
          💬 Send All Reminders ({pendList.length} pending)
        </button>
        <button style={btnStyle("gold")} onClick={()=>setTab("members")}>
          👥 Members
        </button>
        {canEdit && (
          <button style={btnStyle("ghost")} onClick={()=>{setModal("settings");setModalData({upiId,upiName,amount});}}>
            ⚙ Settings
          </button>
        )}
        {Notification.permission!=="granted" &&
          <button style={btnStyle("dark")} onClick={()=>Notification.requestPermission().then(p=>showToast(p==="granted"?"🔔 Reminders enabled!":"Blocked in browser","info"))}>
            🔔 Enable Reminders
          </button>}
      </div>

      {/* Paid / Pending columns */}
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14}}>
        <div>
          <p className="fade-up s4" style={{fontSize:11,color:"#5A5A72",textTransform:"uppercase",letterSpacing:".1em",marginBottom:10}}>
            Paid this month
          </p>
          <div style={{display:"flex",flexDirection:"column",gap:6}}>
            {paidList.length===0
              ? <p style={{fontSize:13,color:"#3A3A52",padding:"10px 0"}}>No payments yet</p>
              : paidList.map((m,i)=>(
                <div key={m.id} className={`fade-up s${Math.min(i+1,6)}`}
                  style={{display:"flex",alignItems:"center",gap:10,padding:"10px 14px",
                    background:"#0D1F14",border:"1px solid #4ADE8022",borderRadius:10,cursor:"pointer"}}
                  onClick={()=>togglePaid(m.id,m.name)}>
                  <Avatar name={m.name} idx={members.indexOf(m)} size={32} paid/>
                  <div style={{flex:1,minWidth:0}}>
                    <p style={{fontSize:13,fontWeight:500,color:"#F0EAD6",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{m.name}</p>
                    <p style={{fontSize:11,color:"#4ADE80"}}>paid · {paidOn(m.id)}</p>
                  </div>
                  <Pill color="#4ADE80">{rupee(amount)}</Pill>
                </div>
              ))}
          </div>
        </div>
        <div>
          <p className="fade-up s4" style={{fontSize:11,color:"#5A5A72",textTransform:"uppercase",letterSpacing:".1em",marginBottom:10}}>
            Pending
          </p>
          <div style={{display:"flex",flexDirection:"column",gap:6}}>
            {pendList.length===0
              ? <p style={{fontSize:13,color:"#4ADE80",padding:"10px 0"}}>Everyone paid! 🎉</p>
              : pendList.map((m,i)=>(
                <div key={m.id} className={`fade-up s${Math.min(i+1,6)}`}
                  style={{display:"flex",alignItems:"center",gap:8,padding:"10px 12px",
                    background:"#0F0F16",border:"1px solid #1E1E2A",borderRadius:10}}>
                  <Avatar name={m.name} idx={members.indexOf(m)} size={32}/>
                  <div style={{flex:1,minWidth:0}}>
                    <p style={{fontSize:13,fontWeight:500,color:"#F0EAD6",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{m.name}</p>
                    <p style={{fontSize:11,color:"#5A5A72"}}>{m.phone?`+91 ${ph9(m.phone)}`:"no number"}</p>
                  </div>
                  <button style={{...btnStyle("wa"),padding:"5px 10px",fontSize:11}} onClick={()=>sendWA(m)}>💬</button>
                  <button style={{...btnStyle("ghost"),padding:"5px 10px",fontSize:11}} onClick={()=>togglePaid(m.id,m.name)}>✓</button>
                </div>
              ))}
          </div>
        </div>
      </div>

      {/* Recent transactions */}
      {history.length>0 && (
        <div className="fade-up" style={{marginTop:22}}>
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:10}}>
            <p style={{fontSize:11,color:"#5A5A72",textTransform:"uppercase",letterSpacing:".1em"}}>Recent Transactions</p>
            <button style={{...btnStyle("ghost"),padding:"4px 10px",fontSize:11}} onClick={()=>setTab("history")}>View All →</button>
          </div>
          <div style={{display:"flex",flexDirection:"column",gap:5}}>
            {history.slice(0,5).map(h=>(
              <div key={h.id} style={{display:"flex",alignItems:"center",gap:12,padding:"10px 14px",
                background:"#0F0F16",border:"1px solid #1E1E2A",borderRadius:10}}>
                <div style={{width:7,height:7,borderRadius:"50%",background:"#4ADE80",flexShrink:0}}/>
                <p style={{flex:1,fontSize:13,color:"#C8C0A8",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{h.member}</p>
                <p style={{fontSize:11,color:"#5A5A72",flexShrink:0}}>{mLabel(h.month)}</p>
                <Pill color="#4ADE80">{rupee(h.amount)}</Pill>
                <p style={{fontSize:11,color:"#3A3A52",minWidth:72,textAlign:"right",fontFamily:"'DM Mono',monospace"}}>{h.date}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  /* ── MEMBERS TAB ── */
  const Members = () => (
    <div className="fade-in">
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:14,flexWrap:"wrap",gap:10}}>
        <div>
          <p style={{fontSize:16,fontWeight:600,fontFamily:"'Cormorant Garamond',serif"}}>Team Members</p>
          <p style={{fontSize:12,color:"#5A5A72",marginTop:2}}>{members.length} members · tap card to mark paid/unpaid</p>
        </div>
        <div style={{display:"flex",gap:8}}>
          {pendList.filter(m=>ph9(m.phone).length===10).length>0 &&
            <button style={btnStyle("wa")} onClick={sendAll}>💬 Send All ({pendList.length})</button>}
          {canEdit && <button style={btnStyle("gold")} onClick={()=>{setModal("addMember");setModalData({});}}>+ Add</button>}
        </div>
      </div>

      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(280px,1fr))",gap:10}}>
        {members.map((m,i)=>{
          const paid=isPaid(m.id), waOk=ph9(m.phone).length===10, wasSent=sent.has(m.id);
          return (
            <div key={m.id} className={`fade-up s${Math.min(i%6+1,6)}`} style={{
              display:"flex",alignItems:"center",gap:12,padding:"13px 15px",
              background:paid?"linear-gradient(135deg,#0D1F14,#0A1A10)":"#0F0F16",
              border:`1px solid ${paid?"#4ADE8033":"#1E1E2A"}`,
              borderRadius:12,cursor:"pointer",transition:"all .2s",position:"relative",overflow:"hidden"}}>
              <div onClick={()=>togglePaid(m.id,m.name)}>
                <Avatar name={m.name} idx={i} size={44} paid={paid}/>
              </div>
              <div style={{flex:1,minWidth:0}} onClick={()=>togglePaid(m.id,m.name)}>
                <p style={{fontSize:13,fontWeight:600,color:"#F0EAD6",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{m.name}</p>
                <p style={{fontSize:11,color:paid?"#4ADE80":"#5A5A72",marginTop:2}}>
                  {paid?`✓ paid · ${paidOn(m.id)}`:waOk?`+91 ${ph9(m.phone)}`:"no number added"}
                </p>
              </div>
              <div style={{display:"flex",gap:5,flexShrink:0}}>
                {!paid && (
                  <button title={waOk?"Send WhatsApp reminder":"Add phone number first"}
                    style={{...btnStyle(wasSent?"dark":"wa"),padding:"6px 10px",fontSize:11,
                      opacity:waOk?1:.4,cursor:waOk?"pointer":"not-allowed"}}
                    onClick={()=>waOk&&sendWA(m)}>
                    {wasSent?"✓ Sent":"💬"}
                  </button>
                )}
                {canEdit && (
                  <button style={{...btnStyle("dark"),padding:"6px 10px",fontSize:11}}
                    onClick={()=>{setModal("editMember");setModalData(m);}}>✏</button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* QR + message preview */}
      <div className="fade-up" style={{marginTop:22,background:"#0F0F16",border:"1px solid #1E1E2A",borderRadius:14,padding:"20px",display:"flex",gap:20,flexWrap:"wrap",alignItems:"flex-start"}}>
        <div>
          <p style={{fontSize:11,color:"#5A5A72",textTransform:"uppercase",letterSpacing:".1em",marginBottom:10}}>Payment QR · Screenshot & share on group</p>
          <div style={{background:"#F0EAD6",padding:8,borderRadius:12,display:"inline-block"}}>
            <QRCanvas value={upiQrValue} size={160}/>
          </div>
          <p style={{fontSize:11,color:"#5A5A72",marginTop:8}}>GPay · PhonePe · Paytm · all UPI apps</p>
          <p style={{fontSize:10,color:"#3A3A52",marginTop:3,fontFamily:"'DM Mono',monospace"}}>{upiId}</p>
        </div>
        <div style={{flex:1,minWidth:200}}>
          <p style={{fontSize:11,color:"#5A5A72",textTransform:"uppercase",letterSpacing:".1em",marginBottom:8}}>WhatsApp Message Preview</p>
          <pre style={{fontSize:11,color:"#C8C0A8",background:"#090910",border:"1px solid #1E1E2A",
            borderRadius:10,padding:"14px",fontFamily:"'DM Mono',monospace",whiteSpace:"pre-wrap",lineHeight:1.75,wordBreak:"break-all"}}>
            {buildMsg({name:"Team Member"})}
          </pre>
          <p style={{fontSize:11,color:"#5A5A72",marginTop:8}}>
            The <span style={{color:"#D4AF5C"}}>upi:// link</span> in the message opens GPay / PhonePe / Paytm on Android with ₹{amount} pre-filled.
          </p>
        </div>
      </div>
    </div>
  );

  /* ── HISTORY TAB ── */
  const History = () => (
    <div className="fade-in">
      {/* Header row */}
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:14,flexWrap:"wrap",gap:10}}>
        <div>
          <p style={{fontSize:16,fontWeight:600,fontFamily:"'Cormorant Garamond',serif"}}>Transaction History</p>
          <p style={{fontSize:12,color:"#5A5A72",marginTop:2}}>{history.length} transactions · {rupee(totalAll)} total</p>
        </div>
        <div style={{display:"flex",gap:8,alignItems:"center",flexWrap:"wrap"}}>
          <input placeholder="Search member…" value={hFilter} onChange={e=>setHFilter(e.target.value)}
            style={{...inp,width:160,padding:"7px 12px",fontSize:12}}/>
          <select value={hMonth} onChange={e=>setHMonth(e.target.value)}
            style={{...inp,width:160,padding:"7px 12px",fontSize:12,appearance:"none",cursor:"pointer"}}>
            <option value="all">All months</option>
            {allMonths.map(m=><option key={m} value={m}>{mLabel(m)}</option>)}
          </select>
          {history.length>0 && canEdit && (
            <button style={{...btnStyle("danger"),padding:"7px 13px",fontSize:12}}
              onClick={()=>setConfirm({
                title:"Clear all history?",
                desc:"This permanently deletes all transaction records across every month. Payment statuses for the current month are NOT affected.",
                label:"Clear History",
                action:clearHistory,
              })}>
              🗑 Clear All History
            </button>
          )}
        </div>
      </div>

      {/* Clear month filters */}
      {hMonth!=="all" && canEdit && (
        <div style={{marginBottom:12}}>
          <button style={{...btnStyle("danger"),padding:"6px 12px",fontSize:11}}
            onClick={()=>setConfirm({
              title:`Clear ${mLabel(hMonth)} payments?`,
              desc:`This will remove all ${filteredHistory.filter(h=>h.month===hMonth).length} payment records for ${mLabel(hMonth)} and reset all member statuses for that month.`,
              label:`Clear ${mLabel(hMonth)}`,
              action:()=>clearMonthPayments(hMonth),
            })}>
            🗑 Clear {mLabel(hMonth)} data
          </button>
        </div>
      )}

      {filteredHistory.length===0 ? (
        <div style={{textAlign:"center",padding:"3rem",color:"#3A3A52"}}>
          <p style={{fontSize:32,marginBottom:12}}>📭</p>
          <p style={{fontSize:14}}>{history.length===0?"No transactions yet. Mark members as paid to start recording.":"No results match your filter."}</p>
        </div>
      ) : (
        <div style={{display:"flex",flexDirection:"column",gap:18}}>
          {/* Group by month */}
          {[...new Set(filteredHistory.map(h=>h.month))].map(mo=>{
            const rows=filteredHistory.filter(h=>h.month===mo);
            const moTotal=rows.reduce((s,h)=>s+(h.amount||0),0);
            return (
              <div key={mo} className="fade-up">
                <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:8}}>
                  <p style={{fontSize:14,fontWeight:600,color:"#D4AF5C",fontFamily:"'Cormorant Garamond',serif",letterSpacing:".3px"}}>
                    {mLabel(mo)}
                  </p>
                  <div style={{display:"flex",gap:10,alignItems:"center"}}>
                    <p style={{fontSize:11,color:"#5A5A72"}}>{rows.length} payments</p>
                    <Pill color="#D4AF5C">{rupee(moTotal)}</Pill>
                    {canEdit && (
                      <button style={{...btnStyle("danger"),padding:"4px 10px",fontSize:10}}
                        onClick={()=>setConfirm({
                          title:`Clear ${mLabel(mo)} data?`,
                          desc:`Removes all ${rows.length} payment records for ${mLabel(mo)} and resets member statuses for that month.`,
                          label:"Clear",
                          action:()=>clearMonthPayments(mo),
                        })}>🗑</button>
                    )}
                  </div>
                </div>
                <div style={{background:"#0F0F16",border:"1px solid #1E1E2A",borderRadius:12,overflow:"hidden"}}>
                  {rows.map((h,i)=>(
                    <div key={h.id} style={{display:"flex",alignItems:"center",gap:12,padding:"11px 16px",
                      borderTop:i===0?"none":"1px solid #1E1E2A"}}>
                      <div style={{width:7,height:7,borderRadius:"50%",background:"#4ADE80",flexShrink:0}}/>
                      <p style={{flex:1,fontSize:13,color:"#C8C0A8",fontWeight:500,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{h.member}</p>
                      <p style={{fontSize:11,color:"#5A5A72",flexShrink:0}}>{h.note||"—"}</p>
                      <Pill color="#4ADE80">{rupee(h.amount)}</Pill>
                      <p style={{fontSize:11,color:"#3A3A52",minWidth:80,textAlign:"right",fontFamily:"'DM Mono',monospace",flexShrink:0}}>{h.date}</p>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  /* ── MODALS ── */
  const overlayStyle = {position:"fixed",inset:0,background:"#00000099",zIndex:1000,
    display:"flex",alignItems:"center",justifyContent:"center",backdropFilter:"blur(6px)"};
  const boxStyle = {background:"#13131A",border:"1px solid #2A2A3A",borderRadius:16,padding:"24px",
    width:"100%",maxWidth:440,position:"relative",boxShadow:"0 24px 64px #000000CC"};

  const ModalContent = () => {
    const [form,setForm]=useState({...modalData});
    const F = ({label,field,placeholder,type="text"})=>(
      <div style={{marginBottom:14}}>
        <label style={{fontSize:11,color:"#5A5A72",display:"block",marginBottom:6,textTransform:"uppercase",letterSpacing:".08em"}}>{label}</label>
        <input type={type} value={form[field]||""} placeholder={placeholder}
          style={inp}
          onChange={e=>setForm(f=>({...f,[field]:e.target.value}))}/>
      </div>
    );

    if (modal==="addMember") return (
      <div style={overlayStyle} onClick={()=>setModal(null)}>
        <div className="fade-up" style={boxStyle} onClick={e=>e.stopPropagation()}>
          <p style={{fontSize:18,fontWeight:600,fontFamily:"'Cormorant Garamond',serif",marginBottom:18}}>Add Member</p>
          <F label="Full Name" field="name" placeholder="e.g. Ravi Kumar"/>
          <F label="WhatsApp Number" field="phone" placeholder="10-digit mobile number" type="tel"/>
          <div style={{display:"flex",gap:8,justifyContent:"flex-end",marginTop:4}}>
            <button style={btnStyle("dark")} onClick={()=>setModal(null)}>Cancel</button>
            <button style={btnStyle("gold")} onClick={()=>{
              if(!form.name?.trim()){showToast("Name is required","error");return;}
              addMember(form.name,form.phone||"");
            }}>Add Member</button>
          </div>
        </div>
      </div>
    );

    if (modal==="editMember") return (
      <div style={overlayStyle} onClick={()=>setModal(null)}>
        <div className="fade-up" style={boxStyle} onClick={e=>e.stopPropagation()}>
          <p style={{fontSize:18,fontWeight:600,fontFamily:"'Cormorant Garamond',serif",marginBottom:18}}>Edit Member</p>
          <F label="Full Name" field="name" placeholder="Full name"/>
          <F label="WhatsApp Number" field="phone" placeholder="10-digit mobile number" type="tel"/>
          <div style={{display:"flex",gap:8,justifyContent:"space-between",marginTop:4}}>
            <button style={btnStyle("danger")} onClick={()=>setConfirm({
              title:`Remove ${modalData.name}?`,
              desc:"This member will be removed from the team. Their payment history will remain in records.",
              label:"Remove",
              action:()=>removeMember(modalData.id,modalData.name),
            })}>Remove</button>
            <div style={{display:"flex",gap:8}}>
              <button style={btnStyle("dark")} onClick={()=>setModal(null)}>Cancel</button>
              <button style={btnStyle("gold")} onClick={()=>editMember(modalData.id,form.name||modalData.name,form.phone||"")}>Save</button>
            </div>
          </div>
        </div>
      </div>
    );

    if (modal==="settings") return (
      <div style={overlayStyle} onClick={()=>setModal(null)}>
        <div className="fade-up" style={{...boxStyle,maxWidth:500}} onClick={e=>e.stopPropagation()}>
          <p style={{fontSize:18,fontWeight:600,fontFamily:"'Cormorant Garamond',serif",marginBottom:18}}>⚙ Settings</p>
          <F label="Your UPI ID" field="upiId" placeholder="e.g. name@okaxis"/>
          <F label="Display Name" field="upiName" placeholder="PW Fund"/>
          <F label={`Monthly Amount (₹)`} field="amount" placeholder="200" type="number"/>

          {form.upiId && (
            <div style={{marginBottom:14,display:"flex",gap:14,alignItems:"flex-start",
              background:"#090910",border:"1px solid #1E1E2A",borderRadius:10,padding:"14px"}}>
              <div style={{background:"#F0EAD6",padding:6,borderRadius:8,flexShrink:0}}>
                <QRCanvas value={`upi://pay?pa=${encodeURIComponent(form.upiId)}&pn=${encodeURIComponent(form.upiName||"PW Fund")}&am=${form.amount||amount}&cu=INR`} size={110}/>
              </div>
              <div style={{flex:1,minWidth:0}}>
                <p style={{fontSize:11,color:"#5A5A72",marginBottom:6}}>Live QR Preview</p>
                <p style={{fontSize:11,color:"#D4AF5C",fontFamily:"'DM Mono',monospace",wordBreak:"break-all"}}>{form.upiId}</p>
                <p style={{fontSize:11,color:"#5A5A72",marginTop:8,lineHeight:1.6}}>Screenshot this QR and share it in your team WhatsApp group. Anyone can scan to pay.</p>
              </div>
            </div>
          )}

          <div style={{background:"#0D1520",border:"1px solid #1E3050",borderRadius:10,padding:"12px 14px",marginBottom:16}}>
            <p style={{fontSize:12,color:"#60A5FA",fontWeight:500,marginBottom:4}}>💡 How the payment link works</p>
            <p style={{fontSize:12,color:"#5A7A9A",lineHeight:1.65}}>
              The WhatsApp message includes a <code style={{color:"#D4AF5C",fontFamily:"'DM Mono',monospace",fontSize:11}}>upi://</code> deep link. On Android, tapping it opens an app chooser (GPay, PhonePe, Paytm etc.) with your UPI ID and ₹{form.amount||amount} already filled in — they just need to confirm.
            </p>
          </div>

          {history.length>0 && (
            <div style={{marginBottom:14}}>
              <button style={{...btnStyle("danger"),width:"100%",justifyContent:"center"}}
                onClick={()=>{setModal(null);setConfirm({
                  title:"Clear all history?",
                  desc:"This permanently deletes all transaction records across every month.",
                  label:"Clear History",
                  action:clearHistory,
                });}}>
                🗑 Clear All Transaction History
              </button>
            </div>
          )}

          <div style={{display:"flex",gap:8,justifyContent:"flex-end"}}>
            <button style={btnStyle("dark")} onClick={()=>setModal(null)}>Cancel</button>
            <button style={btnStyle("gold")} onClick={()=>saveSettings(form.upiId||"",form.upiName||"PW Fund",form.amount||amount)}>Save Settings</button>
          </div>
        </div>
      </div>
    );
    return null;
  };

  /* ── RENDER ── */
  const TABS = [
    {id:"dashboard",label:"📊 Dashboard"},
    {id:"members",  label:"👥 Members"},
    {id:"history",  label:"🧾 History"},
  ];

  return (
    <div style={{height:"100vh",display:"flex",flexDirection:"column",background:"#09090E",
      backgroundImage:"radial-gradient(ellipse at 15% 0%,#1A1508 0%,transparent 55%),radial-gradient(ellipse at 85% 100%,#080D1A 0%,transparent 55%)",
      overflow:"hidden",position:"relative"}}>

      {/* Noise overlay */}
      <div style={{position:"absolute",inset:0,opacity:.5,pointerEvents:"none",zIndex:0,
        backgroundImage:"url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='200' height='200' filter='url(%23n)' opacity='.03'/%3E%3C/svg%3E\")"}}/>

      {/* ── Header ── */}
      <div style={{padding:"16px 24px 0",flexShrink:0,zIndex:10,position:"relative"}}>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:14}}>
          <div style={{display:"flex",alignItems:"center",gap:10}}>
            <div style={{width:38,height:38,background:"linear-gradient(135deg,#D4AF5C,#8B6914)",
              borderRadius:11,display:"flex",alignItems:"center",justifyContent:"center",
              fontSize:20,boxShadow:"0 4px 16px #D4AF5C44",flexShrink:0}}>👥</div>
            <div>
              <p style={{fontSize:17,fontWeight:700,fontFamily:"'Cormorant Garamond',serif",letterSpacing:".3px"}}>PW Fund</p>
              <p style={{fontSize:11,color:"#5A5A72",marginTop:1}}>{rupee(amount)}/member · {members.length} members · {upiId}</p>
            </div>
          </div>
          <div style={{display:"flex",gap:8,alignItems:"center"}}>
            <button style={{width:28,height:28,background:"#13131A",border:"1px solid #1E1E2A",color:"#8A8A9A",
              borderRadius:8,cursor:"pointer",fontSize:14,display:"flex",alignItems:"center",justifyContent:"center",transition:"all .15s"}}
              onClick={()=>shiftMonth(-1)}>‹</button>
            <span style={{fontSize:13,fontWeight:500,minWidth:138,textAlign:"center",color:"#C8C0A8"}}>{mLabel(month)}</span>
            <button style={{width:28,height:28,background:"#13131A",border:"1px solid #1E1E2A",color:"#8A8A9A",
              borderRadius:8,cursor:"pointer",fontSize:14,display:"flex",alignItems:"center",justifyContent:"center",transition:"all .15s"}}
              onClick={()=>shiftMonth(1)}>›</button>
            <button style={{...btnStyle("ghost"),padding:"5px 11px",fontSize:11,marginLeft:2}}
              onClick={()=>{setModal("settings");setModalData({upiId,upiName,amount});}}>⚙</button>
          </div>
        </div>

        {/* Tabs */}
        <div style={{display:"flex",gap:2}}>
          {TABS.map(t=>(
            <button key={t.id} onClick={()=>setTab(t.id)} style={{
              fontSize:12,fontWeight:500,padding:"8px 16px",cursor:"pointer",
              borderRadius:"8px 8px 0 0",border:"none",transition:"all .2s",
              background:tab===t.id?"#13131A":"transparent",
              color:tab===t.id?"#D4AF5C":"#5A5A72",
              borderTop:tab===t.id?"1px solid #1E1E2A":"1px solid transparent",
              borderLeft:tab===t.id?"1px solid #1E1E2A":"1px solid transparent",
              borderRight:tab===t.id?"1px solid #1E1E2A":"1px solid transparent",
              display:"flex",alignItems:"center",gap:5,
            }}>
              {t.label}
              {t.id==="members" && pendList.length>0 &&
                <span style={{background:"#F87171",color:"#fff",fontSize:9,borderRadius:99,
                  padding:"1px 5px",fontWeight:700}}>{pendList.length}</span>}
              {t.id==="history" && history.length>0 &&
                <span style={{background:"#D4AF5C22",color:"#D4AF5C",fontSize:9,borderRadius:99,
                  padding:"1px 5px",fontWeight:700}}>{history.length}</span>}
            </button>
          ))}
        </div>
      </div>

      {/* ── Content ── */}
      <div key={tab} style={{flex:1,overflowY:"auto",padding:"20px 24px 24px",
        background:"#13131A",borderTop:"1px solid #1E1E2A",position:"relative",zIndex:5}}>
        {tab==="dashboard" && <Dashboard/>}
        {tab==="members"   && <Members/>}
        {tab==="history"   && <History/>}
      </div>

      {/* ── Modals ── */}
      {modal && <ModalContent/>}

      {/* ── Confirm Dialog ── */}
      {confirm && (
        <ConfirmDialog
          title={confirm.title}
          desc={confirm.desc}
          confirmLabel={confirm.label}
          onConfirm={confirm.action}
          onCancel={()=>setConfirm(null)}
        />
      )}

      {/* ── Toast ── */}
      {toast && <Toast msg={toast.msg} type={toast.type}/>}
    </div>
  );
}
