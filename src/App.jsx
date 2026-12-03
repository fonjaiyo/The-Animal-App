import { useEffect, useMemo, useState } from 'react';
import { supabase } from './lib/supabaseClient';

const THEME_STORAGE_KEY = 'the_animal_theme_v01';
const SESSION_USER_STORAGE_KEY = 'the_animal_session_user_v01';

const THEMES = {
  retro_green: {
    id: 'retro_green',
    label: 'จอเขียวโบราณ (CRT)',
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
    pageBg: '#061109',
    cardBg: '#0b1d11',
    softBg: '#0f2718',
    tableHeadBg: '#13311e',
    border: '#255936',
    accentBorder: '#43b868',
    text: '#d9ffe3',
    muted: '#7ec493',
    primaryTitle: '#69f08a',
    secondaryTitle: '#a7ffbe',
    btnBg: '#195c2e',
    btnText: '#eafff0',
    btnSecondaryBg: '#0d2215',
    btnSecondaryText: '#9ef2b4',
    badgeConsignmentBg: '#173a22',
    badgeConsignmentText: '#8cf2a7',
    badgeStoreBg: '#0f2d1b',
    badgeStoreText: '#69f08a',
    successBg: '#0d2b18',
    successBorder: '#37a85c',
    successText: '#7bf599',
    dangerBg: '#2a0d12',
    dangerBorder: '#c94a5a',
    dangerText: '#ff9aa6',
  },
  animal_classic: {
    id: 'animal_classic',
    label: 'The Animal เดิม',
    fontFamily: 'system-ui, -apple-system, sans-serif',
    pageBg: '#f6faf5',
    cardBg: '#ffffff',
    softBg: '#fdf8f3',
    tableHeadBg: '#f7efe4',
    border: '#d8cbb8',
    accentBorder: '#7c4a27',
    text: '#1f2937',
    muted: '#4b5563',
    primaryTitle: '#c92a2a',
    secondaryTitle: '#5c3419',
    btnBg: '#7c4a27',
    btnText: '#ffffff',
    btnSecondaryBg: '#fdf8f3',
    btnSecondaryText: '#5c3419',
    badgeConsignmentBg: '#fdf3e7',
    badgeConsignmentText: '#7c4a27',
    badgeStoreBg: '#e7f3ea',
    badgeStoreText: '#235a32',
    successBg: '#ebfbee',
    successBorder: '#8ce99a',
    successText: '#1b5e20',
    dangerBg: '#fff5f5',
    dangerBorder: '#ffa8a8',
    dangerText: '#b91c1c',
  },
  anime_pastel: {
    id: 'anime_pastel',
    label: 'อนิเมะญี่ปุ่น',
    fontFamily: '"Hiragino Maru Gothic ProN", "Yu Gothic", system-ui, sans-serif',
    pageBg: '#fff7fb',
    cardBg: '#ffffff',
    softBg: '#f3f8ff',
    tableHeadBg: '#eef4ff',
    border: '#e5d4f7',
    accentBorder: '#ff7eb6',
    text: '#2b2540',
    muted: '#6b628a',
    primaryTitle: '#e05297',
    secondaryTitle: '#4c5fd7',
    btnBg: '#6c63ff',
    btnText: '#ffffff',
    btnSecondaryBg: '#fff0f7',
    btnSecondaryText: '#b83272',
    badgeConsignmentBg: '#fff0f7',
    badgeConsignmentText: '#c23b7c',
    badgeStoreBg: '#eaf7ff',
    badgeStoreText: '#2563eb',
    successBg: '#ecfdf5',
    successBorder: '#6ee7b7',
    successText: '#065f46',
    dangerBg: '#fff1f2',
    dangerBorder: '#fda4af',
    dangerText: '#9f1239',
  },
  storybook: {
    id: 'storybook',
    label: 'สมุดนิทาน',
    fontFamily: 'Georgia, "Times New Roman", serif',
    pageBg: '#0f1c38',
    cardBg: '#17294d',
    softBg: '#1f3663',
    tableHeadBg: '#253f73',
    border: '#4868a3',
    accentBorder: '#e5b84b',
    text: '#f8f3e6',
    muted: '#b9c8e8',
    primaryTitle: '#ffd166',
    secondaryTitle: '#f8f3e6',
    btnBg: '#c93b4b',
    btnText: '#fff9ec',
    btnSecondaryBg: '#132240',
    btnSecondaryText: '#ffd166',
    badgeConsignmentBg: '#362c1c',
    badgeConsignmentText: '#ffd166',
    badgeStoreBg: '#153b3a',
    badgeStoreText: '#8ce0d0',
    successBg: '#12352c',
    successBorder: '#47b89c',
    successText: '#9ef0d8',
    dangerBg: '#3b1522',
    dangerBorder: '#e06c88',
    dangerText: '#ffadc0',
  },
};

const emptyLocationForm = {
  code: '',
  name: '',
  location_type: 'consignment',
  commission_rate: '35',
  contact_info: '',
  is_active: true,
};

const emptyProductForm = {
  sku: '',
  name: '',
  category: '',
  unit_price: '',
  note: '',
  is_active: true,
};

const emptyUserForm = {
  full_name: '',
  username: '',
  access_code: '',
  role: 'staff',
  assigned_location_id: '',
  is_active: true,
};

export default function App() {
  const [themeId, setThemeId] = useState(() => {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    return saved && THEMES[saved] ? saved : 'retro_green';
  });

  const theme = THEMES[themeId] || THEMES.retro_green;

  const [activeTab, setActiveTab] = useState('workspace');
  const [locations, setLocations] = useState([]);
  const [products, setProducts] = useState([]);
  const [users, setUsers] = useState([]);
  const [stocks, setStocks] = useState([]);
  const [restocks, setRestocks] = useState([]);
  const [batches, setBatches] = useState([]);
  const [batchItems, setBatchItems] = useState([]);

  const [sessionUserId, setSessionUserId] = useState(() => {
    return localStorage.getItem(SESSION_USER_STORAGE_KEY) || '';
  });
  const [isFreeTrialMode, setIsFreeTrialMode] = useState(false);

  const [loginUsername, setLoginUsername] = useState('');
  const [loginCode, setLoginCode] = useState('');
  const [loginError, setLoginError] = useState('');

  const [selectedLocationId, setSelectedLocationId] = useState('');
  const [remainingInputs, setRemainingInputs] = useState({});
  const [restockInputs, setRestockInputs] = useState({});
  const [restockDate, setRestockDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [restockNote, setRestockNote] = useState('');

  const [settledDate, setSettledDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [periodLabel, setPeriodLabel] = useState('');
  const [damageLossAmount, setDamageLossAmount] = useState('0');
  const [batchNote, setBatchNote] = useState('');
  const [paidDateInput, setPaidDateInput] = useState(() => new Date().toISOString().slice(0, 10));
  const [paidAmountInput, setPaidAmountInput] = useState('');

  const [historyLocationFilter, setHistoryLocationFilter] = useState('all');

  const [locForm, setLocForm] = useState(emptyLocationForm);
  const [prodForm, setProdForm] = useState(emptyProductForm);
  const [userForm, setUserForm] = useState(emptyUserForm);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    localStorage.setItem(THEME_STORAGE_KEY, themeId);
  }, [themeId]);

  useEffect(() => {
    if (sessionUserId) {
      localStorage.setItem(SESSION_USER_STORAGE_KEY, sessionUserId);
    } else {
      localStorage.removeItem(SESSION_USER_STORAGE_KEY);
    }
  }, [sessionUserId]);

  function notify(msg) {
    setStatusMsg(msg);
    setErrorMsg('');
    setTimeout(() => setStatusMsg(''), 3500);
  }

  async function loadAllData() {
    setLoading(true);
    setErrorMsg('');

    const [locRes, prodRes, userRes, stockRes, restockRes, batchRes, itemRes] = await Promise.all([
      supabase.from('locations').select('*').order('created_at', { ascending: true }),
      supabase.from('products').select('*').order('created_at', { ascending: true }),
      supabase.from('app_users').select('*').order('created_at', { ascending: true }),
      supabase.from('location_stocks').select('*').order('updated_at', { ascending: false }),
      supabase.from('stock_restocks').select('*').order('created_at', { ascending: false }),
      supabase.from('consignment_settlement_batches').select('*').order('settled_date', { ascending: false }),
      supabase.from('consignment_settlement_items').select('*').order('created_at', { ascending: true }),
    ]);

    const firstErr =
      locRes.error ||
      prodRes.error ||
      userRes.error ||
      stockRes.error ||
      restockRes.error ||
      batchRes.error ||
      itemRes.error;

    if (firstErr) {
      setErrorMsg(firstErr.message || 'โหลดข้อมูลไม่สำเร็จ');
      setLoading(false);
      return;
    }

    const loadedLocs = locRes.data || [];
    const loadedProds = prodRes.data || [];
    const loadedUsers = userRes.data || [];

    setLocations(loadedLocs);
    setProducts(loadedProds);
    setUsers(loadedUsers);
    setStocks(stockRes.data || []);
    setRestocks(restockRes.data || []);
    setBatches(batchRes.data || []);
    setBatchItems(itemRes.data || []);

    setSelectedLocationId((prev) => {
      if (prev && loadedLocs.some((l) => l.id === prev)) return prev;
      const art01 = loadedLocs.find((l) => l.code === 'ART-01');
      return art01 ? art01.id : loadedLocs[0]?.id || '';
    });

    setLoading(false);
  }

  useEffect(() => {
    loadAllData();
  }, []);

  const currentUser = useMemo(() => {
    if (sessionUserId) {
      return users.find((u) => u.id === sessionUserId) || null;
    }
    if (isFreeTrialMode) {
      return users.find((u) => u.role === 'owner') || users[0] || null;
    }
    return null;
  }, [users, sessionUserId, isFreeTrialMode]);

  const isAuthenticated = Boolean(currentUser);
  const isAnimalOwner = currentUser?.role === 'owner';

  const effectiveLocationId = useMemo(() => {
    if (!isAnimalOwner && currentUser?.assigned_location_id) {
      return currentUser.assigned_location_id;
    }
    return selectedLocationId;
  }, [isAnimalOwner, currentUser, selectedLocationId]);

  const activeLocation = useMemo(
    () => locations.find((l) => l.id === effectiveLocationId) || null,
    [locations, effectiveLocationId]
  );

  const locationMap = useMemo(() => {
    const map = {};
    locations.forEach((l) => {
      map[l.id] = l;
    });
    return map;
  }, [locations]);

  const productMap = useMemo(() => {
    const map = {};
    products.forEach((p) => {
      map[p.id] = p;
    });
    return map;
  }, [products]);

  useEffect(() => {
    if (!effectiveLocationId) return;
    const nextRem = {};
    const nextRest = {};

    products.forEach((p) => {
      const st = stocks.find(
        (s) => s.location_id === effectiveLocationId && s.product_id === p.id
      );
      nextRem[p.id] = st ? String(st.remaining_qty) : '0';
      nextRest[p.id] = '';
    });

    setRemainingInputs(nextRem);
    setRestockInputs(nextRest);
  }, [effectiveLocationId, products, stocks]);

  const latestBatchForLocation = useMemo(() => {
    if (!effectiveLocationId) return null;
    const list = batches.filter((b) => b.location_id === effectiveLocationId);
    if (!list.length) return null;
    return [...list].sort((a, b) => String(b.settled_date).localeCompare(String(a.settled_date)))[0];
  }, [batches, effectiveLocationId]);

  const workspaceRows = useMemo(() => {
    if (!effectiveLocationId) return [];
    const rate = Number(activeLocation?.commission_rate ?? 35);

    return products.map((p) => {
      const stockRow = stocks.find(
        (s) => s.location_id === effectiveLocationId && s.product_id === p.id
      );
      const savedRemaining = stockRow ? Number(stockRow.remaining_qty) || 0 : 0;

      const prevItem = latestBatchForLocation
        ? batchItems.find(
            (it) => it.batch_id === latestBatchForLocation.id && it.product_id === p.id
          )
        : null;

      const openingQty = prevItem ? Number(prevItem.counted_remaining_qty) || 0 : savedRemaining;

      const restockedSinceSettle = restocks
        .filter((r) => {
          if (r.location_id !== effectiveLocationId || r.product_id !== p.id) return false;
          if (!latestBatchForLocation?.settled_date) return true;
          return String(r.restocked_date) >= String(latestBatchForLocation.settled_date);
        })
        .reduce((sum, r) => sum + (Number(r.restocked_qty) || 0), 0);

      const enteredRemainingRaw = remainingInputs[p.id];
      const countedRemaining =
        enteredRemainingRaw !== undefined && enteredRemainingRaw !== ''
          ? Math.max(0, Math.floor(Number(enteredRemainingRaw) || 0))
          : savedRemaining;

      const availableQty = prevItem ? openingQty + restockedSinceSettle : savedRemaining;
      const soldQty = Math.max(0, availableQty - countedRemaining);
      const unitPrice = Number(p.unit_price) || 0;
      const grossSales = soldQty * unitPrice;
      const shopShare = (grossSales * rate) / 100;
      const animalShare = grossSales - shopShare;

      return {
        product: p,
        stockRow,
        savedRemaining,
        openingQty,
        restockedSinceSettle,
        countedRemaining,
        soldQty,
        unitPrice,
        grossSales,
        shopShare,
        animalShare,
      };
    });
  }, [
    effectiveLocationId,
    activeLocation,
    products,
    stocks,
    latestBatchForLocation,
    batchItems,
    restocks,
    remainingInputs,
  ]);

  const workspaceSummary = useMemo(() => {
    const rate = Number(activeLocation?.commission_rate ?? 35);
    const grossSales = workspaceRows.reduce((s, r) => s + r.grossSales, 0);
    const shopShare = workspaceRows.reduce((s, r) => s + r.shopShare, 0);
    const animalShare = workspaceRows.reduce((s, r) => s + r.animalShare, 0);
    const damageLoss = Math.max(0, Number(damageLossAmount) || 0);
    const netTransfer = animalShare - damageLoss;
    return { rate, grossSales, shopShare, animalShare, damageLoss, netTransfer };
  }, [workspaceRows, activeLocation, damageLossAmount]);

  function handleLoginSubmit(e) {
    e.preventDefault();
    setLoginError('');
    const uname = loginUsername.trim().toLowerCase();
    const pass = loginCode.trim();

    if (!uname) {
      setLoginError('กรุณากรอก username');
      return;
    }

    const found = users.find(
      (u) =>
        u.is_active !== false &&
        u.username &&
        u.username.toLowerCase() === uname &&
        (!u.access_code || u.access_code === pass)
    );

    if (!found) {
      setLoginError('ไม่พบ username หรือรหัสผ่านไม่ถูกต้อง');
      return;
    }

    setSessionUserId(found.id);
    setIsFreeTrialMode(false);
    setLoginUsername('');
    setLoginCode('');
    if (found.role !== 'owner' && found.assigned_location_id) {
      setSelectedLocationId(found.assigned_location_id);
      setActiveTab('workspace');
    }
    notify(`ยินดีต้อนรับ ${found.full_name}`);
  }

  function handleEnterFreeTrialAsKhunSian() {
    const khunSian = users.find((u) => u.role === 'owner') || users[0];
    setLoginError('');
    setIsFreeTrialMode(true);
    if (khunSian) {
      setSessionUserId(khunSian.id);
      notify(`เปิดโหมดทดลองใช้งาน Free (${khunSian.full_name})`);
    } else {
      notify('เปิดโหมดทดลองใช้งาน Free');
    }
  }

  function handleLogout() {
    setSessionUserId('');
    setIsFreeTrialMode(false);
    setActiveTab('workspace');
  }

  async function handleSaveRemainingStock(productId) {
    if (!effectiveLocationId) return;
    setSaving(true);
    const qty = Math.max(0, Math.floor(Number(remainingInputs[productId]) || 0));

    const { error } = await supabase.from('location_stocks').upsert(
      {
        location_id: effectiveLocationId,
        product_id: productId,
        remaining_qty: qty,
        updated_by_user_id: currentUser?.id || null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'location_id,product_id' }
    );

    setSaving(false);
    if (error) {
      setErrorMsg(error.message);
      return;
    }
    notify(`อัปเดตยอดคงเหลือ "${productMap[productId]?.name || ''}" เป็น ${qty} แล้ว`);
    await loadAllData();
  }

  async function handleSaveAllRemainingStocks() {
    if (!effectiveLocationId) return;
    setSaving(true);
    const rowsToUpsert = products.map((p) => ({
      location_id: effectiveLocationId,
      product_id: p.id,
      remaining_qty: Math.max(0, Math.floor(Number(remainingInputs[p.id]) || 0)),
      updated_by_user_id: currentUser?.id || null,
      updated_at: new Date().toISOString(),
    }));

    const { error } = await supabase
      .from('location_stocks')
      .upsert(rowsToUpsert, { onConflict: 'location_id,product_id' });

    setSaving(false);
    if (error) {
      setErrorMsg(error.message);
      return;
    }
    notify('บันทึกยอดคงเหลือทุกรายการเรียบร้อยแล้ว');
    await loadAllData();
  }

  async function handleRestockProduct(productId) {
    if (!isAnimalOwner) {
      setErrorMsg('เฉพาะฝั่ง The Animal (owner) เท่านั้นที่บันทึกการเติมสินค้าได้');
      return;
    }
    if (!effectiveLocationId) return;

    const addQty = Math.floor(Number(restockInputs[productId]) || 0);
    if (addQty <= 0) {
      setErrorMsg('กรุณากรอกจำนวนที่เติมมากกว่า 0');
      return;
    }

    setSaving(true);

    const { error: restErr } = await supabase.from('stock_restocks').insert([
      {
        location_id: effectiveLocationId,
        product_id: productId,
        restocked_qty: addQty,
        restocked_date: restockDate || new Date().toISOString().slice(0, 10),
        created_by_user_id: currentUser?.id || null,
        note: restockNote.trim() || null,
      },
    ]);

    if (restErr) {
      setSaving(false);
      setErrorMsg(restErr.message);
      return;
    }

    const currentStock = stocks.find(
      (s) => s.location_id === effectiveLocationId && s.product_id === productId
    );
    const nextRemaining = (Number(currentStock?.remaining_qty) || 0) + addQty;

    const { error: stockErr } = await supabase.from('location_stocks').upsert(
      {
        location_id: effectiveLocationId,
        product_id: productId,
        remaining_qty: nextRemaining,
        updated_by_user_id: currentUser?.id || null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'location_id,product_id' }
    );

    setSaving(false);
    if (stockErr) {
      setErrorMsg(stockErr.message);
      return;
    }

    setRestockInputs((prev) => ({ ...prev, [productId]: '' }));
    notify(`เติม "${productMap[productId]?.name || ''}" +${addQty} ชิ้น (คงเหลือใหม่ ${nextRemaining})`);
    await loadAllData();
  }

  async function handleSubmitSettlementBatch(e) {
    e.preventDefault();
    if (!effectiveLocationId) {
      setErrorMsg('กรุณาเลือกร้าน');
      return;
    }

    setSaving(true);

    const batchPayload = {
      location_id: effectiveLocationId,
      settled_date: settledDate || new Date().toISOString().slice(0, 10),
      period_label: periodLabel.trim() || null,
      gross_sales: Number(workspaceSummary.grossSales.toFixed(2)),
      commission_rate: Number(workspaceSummary.rate.toFixed(2)),
      shop_share_amount: Number(workspaceSummary.shopShare.toFixed(2)),
      animal_share_amount: Number(workspaceSummary.animalShare.toFixed(2)),
      damage_loss_amount: Number(workspaceSummary.damageLoss.toFixed(2)),
      net_transfer_amount: Number(workspaceSummary.netTransfer.toFixed(2)),
      status: 'submitted',
      note: batchNote.trim() || null,
      created_by_user_id: currentUser?.id || null,
    };

    const { data: createdBatch, error: batchErr } = await supabase
      .from('consignment_settlement_batches')
      .insert([batchPayload])
      .select()
      .single();

    if (batchErr || !createdBatch) {
      setSaving(false);
      setErrorMsg(batchErr?.message || 'บันทึกการปิดยอดไม่สำเร็จ');
      return;
    }

    const itemsPayload = workspaceRows.map((r) => ({
      batch_id: createdBatch.id,
      product_id: r.product.id,
      opening_qty: r.openingQty,
      restocked_qty: r.restockedSinceSettle,
      counted_remaining_qty: r.countedRemaining,
      sold_qty: r.soldQty,
      unit_price: r.unitPrice,
      gross_sales: Number(r.grossSales.toFixed(2)),
      shop_share_amount: Number(r.shopShare.toFixed(2)),
      animal_share_amount: Number(r.animalShare.toFixed(2)),
    }));

    if (itemsPayload.length > 0) {
      const { error: itemsErr } = await supabase
        .from('consignment_settlement_items')
        .insert(itemsPayload);
      if (itemsErr) {
        setSaving(false);
        setErrorMsg(itemsErr.message);
        return;
      }
    }

    const stockSyncPayload = workspaceRows.map((r) => ({
      location_id: effectiveLocationId,
      product_id: r.product.id,
      remaining_qty: r.countedRemaining,
      updated_by_user_id: currentUser?.id || null,
      updated_at: new Date().toISOString(),
    }));

    if (stockSyncPayload.length > 0) {
      await supabase
        .from('location_stocks')
        .upsert(stockSyncPayload, { onConflict: 'location_id,product_id' });
    }

    setSaving(false);
    setPeriodLabel('');
    setDamageLossAmount('0');
    setBatchNote('');
    notify('ปิดยอดงวดเรียบร้อยแล้ว สามารถดูในหน้าสรุปย้อนหลังการโอนเงินได้ทันที');
    setActiveTab('history');
    await loadAllData();
  }

  async function handleMarkPaid(batch) {
    if (!isAnimalOwner) {
      setErrorMsg('เฉพาะฝั่ง The Animal เท่านั้นที่ยืนยันการโอนเงินได้');
      return;
    }
    const amt =
      paidAmountInput !== '' && !Number.isNaN(Number(paidAmountInput))
        ? Number(paidAmountInput)
        : Number(batch.net_transfer_amount || 0);

    const { error } = await supabase
      .from('consignment_settlement_batches')
      .update({
        status: 'paid',
        paid_date: paidDateInput || new Date().toISOString().slice(0, 10),
        paid_amount: amt,
      })
      .eq('id', batch.id);

    if (error) {
      setErrorMsg(error.message);
      return;
    }
    setPaidAmountInput('');
    notify('บันทึกสถานะโอนเงินเรียบร้อยแล้ว');
    await loadAllData();
  }

  async function handleCreateLocation(e) {
    e.preventDefault();
    if (!isAnimalOwner) return;
    if (!locForm.name.trim()) {
      setErrorMsg('กรุณากรอกชื่อร้านหรือจุดฝากขาย');
      return;
    }
    const { error } = await supabase.from('locations').insert([
      {
        code: locForm.code.trim() || null,
        name: locForm.name.trim(),
        location_type: locForm.location_type,
        commission_rate: Number(locForm.commission_rate) || 35,
        contact_info: locForm.contact_info.trim() || null,
        is_active: true,
      },
    ]);
    if (error) {
      setErrorMsg(error.message);
      return;
    }
    setLocForm(emptyLocationForm);
    notify('เพิ่มร้าน/จุดฝากขายเรียบร้อยแล้ว');
    await loadAllData();
  }

  async function handleCreateProduct(e) {
    e.preventDefault();
    if (!isAnimalOwner) return;
    if (!prodForm.name.trim()) {
      setErrorMsg('กรุณากรอกชื่อสินค้า');
      return;
    }
    const { error } = await supabase.from('products').insert([
      {
        sku: prodForm.sku.trim() || null,
        name: prodForm.name.trim(),
        category: prodForm.category.trim() || null,
        unit_price: Number(prodForm.unit_price) || 0,
        note: prodForm.note.trim() || null,
        is_active: true,
      },
    ]);
    if (error) {
      setErrorMsg(error.message);
      return;
    }
    setProdForm(emptyProductForm);
    notify('เพิ่มสินค้าเรียบร้อยแล้ว');
    await loadAllData();
  }

  async function handleCreateUser(e) {
    e.preventDefault();
    if (!isAnimalOwner) return;
    if (!userForm.full_name.trim()) {
      setErrorMsg('กรุณากรอกชื่อผู้ใช้งาน');
      return;
    }
    const { error } = await supabase.from('app_users').insert([
      {
        full_name: userForm.full_name.trim(),
        username: userForm.username.trim() || null,
        access_code: userForm.access_code.trim() || null,
        role: userForm.role,
        assigned_location_id: userForm.assigned_location_id || null,
        is_active: true,
      },
    ]);
    if (error) {
      setErrorMsg(error.message);
      return;
    }
    setUserForm(emptyUserForm);
    notify('เพิ่มผู้ใช้งานเรียบร้อยแล้ว');
    await loadAllData();
  }

  const filteredBatches = useMemo(() => {
    const base =
      !isAnimalOwner && currentUser?.assigned_location_id
        ? batches.filter((b) => b.location_id === currentUser.assigned_location_id)
        : historyLocationFilter === 'all'
          ? batches
          : batches.filter((b) => b.location_id === historyLocationFilter);

    return [...base].sort((a, b) => String(b.settled_date).localeCompare(String(a.settled_date)));
  }, [batches, isAnimalOwner, currentUser, historyLocationFilter]);

  const fmtMoney = (val) =>
    Number(val || 0).toLocaleString('th-TH', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  const cardStyle = {
    backgroundColor: theme.cardBg,
    color: theme.text,
    border: `1px solid ${theme.border}`,
    borderRadius: themeId === 'retro_green' ? '4px' : '12px',
    padding: '16px',
    marginBottom: '14px',
  };

  const inputStyle = {
    padding: '8px 10px',
    borderRadius: themeId === 'retro_green' ? '3px' : '8px',
    border: `1px solid ${theme.border}`,
    backgroundColor: theme.softBg,
    color: theme.text,
    fontFamily: theme.fontFamily,
    fontSize: '13px',
  };

  const btnPrimary = {
    padding: '8px 14px',
    borderRadius: themeId === 'retro_green' ? '3px' : '8px',
    border: `1px solid ${theme.accentBorder}`,
    backgroundColor: theme.btnBg,
    color: theme.btnText,
    fontFamily: theme.fontFamily,
    fontWeight: 700,
    fontSize: '13px',
    cursor: 'pointer',
  };

  const btnSecondary = {
    padding: '6px 10px',
    borderRadius: themeId === 'retro_green' ? '3px' : '7px',
    border: `1px solid ${theme.border}`,
    backgroundColor: theme.btnSecondaryBg,
    color: theme.btnSecondaryText,
    fontFamily: theme.fontFamily,
    fontWeight: 600,
    fontSize: '12px',
    cursor: 'pointer',
  };

  const stickyHeaderStyle = {
    position: 'sticky',
    left: 0,
    zIndex: 3,
    backgroundColor: theme.tableHeadBg,
    borderRight: `1px solid ${theme.border}`,
    minWidth: '130px',
    maxWidth: '175px',
  };

  const stickyCellStyle = {
    position: 'sticky',
    left: 0,
    zIndex: 2,
    backgroundColor: theme.cardBg,
    borderRight: `1px solid ${theme.border}`,
    minWidth: '130px',
    maxWidth: '175px',
  };

  if (!loading && !isAuthenticated) {
    return (
      <div
        style={{
          minHeight: '100vh',
          backgroundColor: theme.pageBg,
          color: theme.text,
          fontFamily: theme.fontFamily,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px 14px',
        }}
      >
        <div
          style={{
            ...cardStyle,
            width: '100%',
            maxWidth: '440px',
            backgroundColor: theme.cardBg,
            border: `1.5px solid ${theme.accentBorder}`,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
            <span style={{ fontSize: '11px', color: theme.muted }}>THE ANIMAL • V0.1 LOGIN</span>
            <select
              value={themeId}
              onChange={(e) => setThemeId(e.target.value)}
              style={{ ...inputStyle, padding: '4px 8px', fontSize: '12px' }}
            >
              {Object.values(THEMES).map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>

          <h1 style={{ margin: '4px 0 6px', fontSize: '21px', color: theme.primaryTitle }}>
            {themeId === 'retro_green' ? '> SYSTEM LOGIN' : 'เข้าสู่ระบบ The Animal'}
          </h1>
          <p style={{ margin: '0 0 14px', fontSize: '12px', color: theme.muted }}>
            เข้าสู่ระบบด้วยบัญชีร้านรับฝากหรือผู้ดูแล หรือกดเปิดโหมดทดลอง Free สำหรับพี่เษียร
          </p>

          {loginError && (
            <div
              style={{
                padding: '8px 10px',
                borderRadius: '4px',
                backgroundColor: theme.dangerBg,
                border: `1px solid ${theme.dangerBorder}`,
                color: theme.dangerText,
                fontSize: '12px',
                marginBottom: '12px',
              }}
            >
              {loginError}
            </div>
          )}

          <form onSubmit={handleLoginSubmit} style={{ display: 'grid', gap: '10px' }}>
            <label style={{ fontSize: '12px', color: theme.secondaryTitle }}>
              Username
              <input
                placeholder="เช่น Tung หรือ Admin"
                value={loginUsername}
                onChange={(e) => setLoginUsername(e.target.value)}
                style={{ ...inputStyle, width: '100%', marginTop: '4px', boxSizing: 'border-box' }}
              />
            </label>

            <label style={{ fontSize: '12px', color: theme.secondaryTitle }}>
              รหัสผ่าน / Access Code
              <input
                type="password"
                placeholder="กรอกรหัสผ่าน"
                value={loginCode}
                onChange={(e) => setLoginCode(e.target.value)}
                style={{ ...inputStyle, width: '100%', marginTop: '4px', boxSizing: 'border-box' }}
              />
            </label>

            <button type="submit" style={{ ...btnPrimary, width: '100%', padding: '10px' }}>
              เข้าสู่ระบบ
            </button>
          </form>

          <div
            style={{
              marginTop: '14px',
              paddingTop: '12px',
              borderTop: `1px dashed ${theme.border}`,
              display: 'grid',
              gap: '8px',
            }}
          >
            <div style={{ fontSize: '11px', color: theme.muted }}>
              ช่วงทดลองใช้งาน: เปิด Free ให้ทดลองกับพี่เษียรได้ทันที
            </div>
            <button
              type="button"
              onClick={handleEnterFreeTrialAsKhunSian}
              style={{ ...btnSecondary, width: '100%', padding: '9px' }}
            >
              ทดลองใช้งาน Free (มุมมองพี่เษียร)
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: theme.pageBg,
        color: theme.text,
        fontFamily: theme.fontFamily,
        padding: '20px 14px',
      }}
    >
      <div style={{ maxWidth: '1140px', margin: '0 auto' }}>
        <div
          style={{
            ...cardStyle,
            backgroundColor: theme.softBg,
            border: `1.5px solid ${theme.accentBorder}`,
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '12px',
          }}
        >
          <div>
            <div style={{ fontSize: '11px', color: theme.muted, letterSpacing: '0.6px' }}>
              THE ANIMAL • CONSIGNMENT & STOCK SYSTEM V0.1
            </div>
            <h1 style={{ margin: '3px 0 4px', fontSize: '22px', color: theme.primaryTitle }}>
              {themeId === 'retro_green' ? '> THE ANIMAL CONSIGNMENT TERMINAL' : 'The Animal — ระบบฝากขาย & นับสต็อก'}
            </h1>
            <div style={{ fontSize: '13px', color: theme.muted }}>
              คีย์ยอดคงเหลือระหว่างงวด/ปิดงวด • เติมสินค้า • สรุปยอดรวมความเสียหาย • ดูสรุปย้อนหลังการโอนเงิน
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
            <label htmlFor="theme-select" style={{ fontSize: '12px', color: theme.muted }}>
              ธีมหน้าจอ:
            </label>
            <select
              id="theme-select"
              value={themeId}
              onChange={(e) => setThemeId(e.target.value)}
              style={inputStyle}
            >
              {Object.values(THEMES).map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>

            <button type="button" onClick={handleLogout} style={btnSecondary}>
              ออกจากระบบ / สลับผู้ใช้
            </button>
          </div>
        </div>

        {currentUser && (
          <div
            style={{
              ...cardStyle,
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '10px',
              fontSize: '13px',
            }}
          >
            <div>
              ผู้ใช้งาน: <strong style={{ color: theme.primaryTitle }}>{currentUser.full_name}</strong>{' '}
              <span style={{ color: theme.secondaryTitle }}>
                [{isAnimalOwner ? 'The Animal ดูได้ทุกร้าน & เติมของ' : 'ร้านรับฝาก เห็นเฉพาะร้านตนเอง'}]
              </span>
              {isFreeTrialMode && (
                <span style={{ marginLeft: '8px', fontSize: '11px', color: theme.muted }}>
                  (โหมดทดลอง Free)
                </span>
              )}
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
              <span style={{ color: theme.muted }}>ร้านที่กำลังเปิดดู:</span>
              {isAnimalOwner ? (
                <select
                  value={effectiveLocationId}
                  onChange={(e) => setSelectedLocationId(e.target.value)}
                  style={inputStyle}
                >
                  {locations.map((loc) => (
                    <option key={loc.id} value={loc.id}>
                      {loc.name} ({loc.location_type === 'consignment' ? 'ฝากขาย' : 'หน้าร้าน'})
                    </option>
                  ))}
                </select>
              ) : (
                <strong style={{ color: theme.primaryTitle }}>
                  {activeLocation?.name || 'ยังไม่ได้ผูกกับร้านรับฝาก'}
                </strong>
              )}
            </div>
          </div>
        )}

        {statusMsg && (
          <div
            style={{
              ...cardStyle,
              backgroundColor: theme.successBg,
              borderColor: theme.successBorder,
              color: theme.successText,
              fontWeight: 700,
              fontSize: '13px',
            }}
          >
            {statusMsg}
          </div>
        )}

        {errorMsg && (
          <div
            style={{
              ...cardStyle,
              backgroundColor: theme.dangerBg,
              borderColor: theme.dangerBorder,
              color: theme.dangerText,
              fontWeight: 700,
              fontSize: '13px',
            }}
          >
            {errorMsg}
          </div>
        )}

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '14px' }}>
          {[
            { id: 'workspace', label: '1. นับสต็อก & ปิดยอดร้าน' },
            { id: 'history', label: `2. สรุปย้อนหลังการโอนเงิน (${batches.length})` },
            ...(isAnimalOwner
              ? [
                  { id: 'locations', label: `3. ร้าน / จุดฝากขาย (${locations.length})` },
                  { id: 'products', label: `4. สินค้า SKU (${products.length})` },
                  { id: 'users', label: `5. ผู้ใช้งาน & Role (${users.length})` },
                ]
              : []),
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              style={{
                ...btnPrimary,
                backgroundColor: activeTab === tab.id ? theme.btnBg : theme.cardBg,
                color: activeTab === tab.id ? theme.btnText : theme.text,
                border: `1px solid ${activeTab === tab.id ? theme.accentBorder : theme.border}`,
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {loading && <div style={cardStyle}>กำลังโหลดข้อมูลจาก Supabase...</div>}

        {!loading && activeTab === 'workspace' && activeLocation && (
          <>
            <div style={cardStyle}>
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '10px' }}>
                <div>
                  <div style={{ fontSize: '12px', color: theme.muted }}>รายละเอียดร้าน</div>
                  <h2 style={{ margin: '2px 0', fontSize: '18px', color: theme.secondaryTitle }}>
                    {activeLocation.name}{' '}
                    <span
                      style={{
                        fontSize: '12px',
                        padding: '2px 8px',
                        borderRadius: '4px',
                        backgroundColor:
                          activeLocation.location_type === 'consignment'
                            ? theme.badgeConsignmentBg
                            : theme.badgeStoreBg,
                        color:
                          activeLocation.location_type === 'consignment'
                            ? theme.badgeConsignmentText
                            : theme.badgeStoreText,
                      }}
                    >
                      {activeLocation.location_type === 'consignment' ? 'ร้านฝากขาย' : 'สาขา/หน้าร้าน'}
                    </span>
                  </h2>
                  <div style={{ fontSize: '12px', color: theme.muted }}>
                    {activeLocation.contact_info || 'ไม่มีหมายเหตุติดต่อ'}
                  </div>
                </div>

                <div style={{ textAlign: 'right', fontSize: '13px' }}>
                  <div>
                    ส่วนแบ่งร้าน: <strong style={{ color: theme.primaryTitle }}>{fmtMoney(activeLocation.commission_rate)}%</strong>
                  </div>
                  <div style={{ color: theme.muted, fontSize: '12px' }}>
                    ปิดยอดล่าสุด: {latestBatchForLocation?.settled_date || 'ยังไม่เคยปิดยอด'}
                  </div>
                </div>
              </div>

              {isAnimalOwner && (
                <div
                  style={{
                    marginTop: '12px',
                    paddingTop: '12px',
                    borderTop: `1px dashed ${theme.border}`,
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '8px',
                    alignItems: 'center',
                    fontSize: '12px',
                  }}
                >
                  <strong style={{ color: theme.primaryTitle }}>ตั้งค่าการเติมสินค้าเข้าร้าน:</strong>
                  <label>
                    วันที่เติม:{' '}
                    <input
                      type="date"
                      value={restockDate}
                      onChange={(e) => setRestockDate(e.target.value)}
                      style={inputStyle}
                    />
                  </label>
                  <input
                    placeholder="หมายเหตุการเติมของ (เช่น เติมล็อตต้นเดือน)"
                    value={restockNote}
                    onChange={(e) => setRestockNote(e.target.value)}
                    style={{ ...inputStyle, minWidth: '220px' }}
                  />
                </div>
              )}
            </div>

            <div style={cardStyle}>
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '8px',
                  marginBottom: '12px',
                }}
              >
                <h3 style={{ margin: 0, fontSize: '16px', color: theme.primaryTitle }}>
                  รายการสินค้า / จำนวนที่ฝาก / ราคาขาย / จำนวนที่เหลือ
                </h3>
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSaveAllRemainingStocks}
                  style={btnSecondary}
                >
                  บันทึกยอดคงเหลือทั้งหมด (อัปเดตทันที)
                </button>
              </div>

              <div style={{ overflowX: 'auto' }}>
                <table
                  width="100%"
                  cellPadding="8"
                  style={{ borderCollapse: 'collapse', fontSize: '13px', minWidth: '780px' }}
                >
                  <thead>
                    <tr
                      style={{
                        backgroundColor: theme.tableHeadBg,
                        borderBottom: `1.5px solid ${theme.accentBorder}`,
                        textAlign: 'left',
                        color: theme.secondaryTitle,
                      }}
                    >
                      <th style={stickyHeaderStyle}>สินค้า</th>
                      <th style={{ textAlign: 'right' }}>ราคาขาย</th>
                      <th style={{ textAlign: 'right' }}>ยกมา/เติม</th>
                      <th style={{ textAlign: 'right' }}>เหลือล่าสุด</th>
                      <th>จำนวนที่เหลือ</th>
                      {isAnimalOwner && <th>เติมสินค้า</th>}
                      <th style={{ textAlign: 'right' }}>ขาย (ชิ้น)</th>
                      <th style={{ textAlign: 'right' }}>ยอดขาย</th>
                      <th style={{ textAlign: 'right' }}>ส่วนแบ่งร้าน</th>
                      <th style={{ textAlign: 'right' }}>ส่วนแบ่ง Animal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {workspaceRows.map((row) => (
                      <tr key={row.product.id} style={{ borderBottom: `1px solid ${theme.border}` }}>
                        <td style={stickyCellStyle}>
                          <strong>{row.product.name}</strong>
                          {row.product.sku && (
                            <div style={{ color: theme.muted, fontSize: '11px' }}>
                              ({row.product.sku})
                            </div>
                          )}
                        </td>
                        <td style={{ textAlign: 'right' }}>{fmtMoney(row.unitPrice)}</td>
                        <td style={{ textAlign: 'right', color: theme.muted }}>
                          {row.openingQty} + {row.restockedSinceSettle}
                        </td>
                        <td style={{ textAlign: 'right', color: theme.muted }}>
                          {row.savedRemaining}
                        </td>
                        <td>
                          {isAnimalOwner ? (
                            <span style={{ fontWeight: 700, color: theme.primaryTitle }}>
                              {row.savedRemaining}
                            </span>
                          ) : (
                            <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                              <input
                                type="number"
                                min="0"
                                value={remainingInputs[row.product.id] ?? ''}
                                onChange={(e) =>
                                  setRemainingInputs((prev) => ({
                                    ...prev,
                                    [row.product.id]: e.target.value,
                                  }))
                                }
                                style={{ ...inputStyle, width: '74px', textAlign: 'right' }}
                              />
                              <button
                                type="button"
                                disabled={saving}
                                onClick={() => handleSaveRemainingStock(row.product.id)}
                                style={btnSecondary}
                              >
                                บันทึก
                              </button>
                            </div>
                          )}
                        </td>
                        {isAnimalOwner && (
                          <td>
                            <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                              <input
                                type="number"
                                min="1"
                                placeholder="+เติม"
                                value={restockInputs[row.product.id] ?? ''}
                                onChange={(e) =>
                                  setRestockInputs((prev) => ({
                                    ...prev,
                                    [row.product.id]: e.target.value,
                                  }))
                                }
                                style={{ ...inputStyle, width: '72px', textAlign: 'right' }}
                              />
                              <button
                                type="button"
                                disabled={saving}
                                onClick={() => handleRestockProduct(row.product.id)}
                                style={btnSecondary}
                              >
                                เติม
                              </button>
                            </div>
                          </td>
                        )}
                        <td style={{ textAlign: 'right', fontWeight: 700 }}>{row.soldQty}</td>
                        <td style={{ textAlign: 'right' }}>{fmtMoney(row.grossSales)}</td>
                        <td style={{ textAlign: 'right', color: theme.muted }}>{fmtMoney(row.shopShare)}</td>
                        <td style={{ textAlign: 'right', fontWeight: 700, color: theme.primaryTitle }}>
                          {fmtMoney(row.animalShare)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <form onSubmit={handleSubmitSettlementBatch} style={cardStyle}>
              <h3 style={{ marginTop: 0, marginBottom: '12px', fontSize: '16px', color: theme.primaryTitle }}>
                สรุปยอดเงินที่ขาย / ส่วนแบ่งร้าน / ส่วนแบ่ง The Animal & ปิดยอดงวด
              </h3>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
                  gap: '10px',
                  marginBottom: '12px',
                }}
              >
                <div style={{ padding: '10px', backgroundColor: theme.softBg, borderRadius: '6px', border: `1px solid ${theme.border}` }}>
                  <div style={{ fontSize: '11px', color: theme.muted }}>ยอดเงินที่ขายรวม</div>
                  <div style={{ fontSize: '17px', fontWeight: 700 }}>{fmtMoney(workspaceSummary.grossSales)}</div>
                </div>
                <div style={{ padding: '10px', backgroundColor: theme.softBg, borderRadius: '6px', border: `1px solid ${theme.border}` }}>
                  <div style={{ fontSize: '11px', color: theme.muted }}>ส่วนแบ่งร้าน ({fmtMoney(workspaceSummary.rate)}%)</div>
                  <div style={{ fontSize: '17px', fontWeight: 700 }}>{fmtMoney(workspaceSummary.shopShare)}</div>
                </div>
                <div style={{ padding: '10px', backgroundColor: theme.softBg, borderRadius: '6px', border: `1px solid ${theme.border}` }}>
                  <div style={{ fontSize: '11px', color: theme.muted }}>ส่วนแบ่ง The Animal</div>
                  <div style={{ fontSize: '17px', fontWeight: 700, color: theme.primaryTitle }}>
                    {fmtMoney(workspaceSummary.animalShare)}
                  </div>
                </div>
                <div style={{ padding: '10px', backgroundColor: theme.softBg, borderRadius: '6px', border: `1px solid ${theme.accentBorder}` }}>
                  <div style={{ fontSize: '11px', color: theme.muted }}>ยอดโอนสุทธิหลังหักความเสียหาย</div>
                  <div style={{ fontSize: '17px', fontWeight: 700, color: theme.secondaryTitle }}>
                    {fmtMoney(workspaceSummary.netTransfer)}
                  </div>
                </div>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                  gap: '10px',
                  alignItems: 'center',
                }}
              >
                <label style={{ fontSize: '12px', color: theme.muted }}>
                  วันที่ปิดยอด
                  <input
                    type="date"
                    value={settledDate}
                    onChange={(e) => setSettledDate(e.target.value)}
                    style={{ ...inputStyle, width: '100%', marginTop: '4px' }}
                  />
                </label>

                <label style={{ fontSize: '12px', color: theme.muted }}>
                  รอบ / ช่วงเวลา
                  <input
                    placeholder="เช่น งวดต้น ธ.ค. หรือ พ.ย. 69"
                    value={periodLabel}
                    onChange={(e) => setPeriodLabel(e.target.value)}
                    style={{ ...inputStyle, width: '100%', marginTop: '4px' }}
                  />
                </label>

                <label style={{ fontSize: '12px', color: theme.primaryTitle, fontWeight: 700 }}>
                  ยอดรวมความเสียหาย (บาท)
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={damageLossAmount}
                    onChange={(e) => setDamageLossAmount(e.target.value)}
                    style={{ ...inputStyle, width: '100%', marginTop: '4px' }}
                  />
                </label>

                <label style={{ fontSize: '12px', color: theme.muted }}>
                  หมายเหตุปิดยอด
                  <input
                    placeholder="เช่น โอนแล้ว / รอโอน"
                    value={batchNote}
                    onChange={(e) => setBatchNote(e.target.value)}
                    style={{ ...inputStyle, width: '100%', marginTop: '4px' }}
                  />
                </label>
              </div>

              <div style={{ marginTop: '14px', display: 'flex', justifyContent: 'flex-end' }}>
                <button type="submit" disabled={saving} style={btnPrimary}>
                  {saving ? 'กำลังบันทึก...' : 'ยืนยันปิดยอดงวดนี้'}
                </button>
              </div>
            </form>
          </>
        )}

        {!loading && activeTab === 'history' && (
          <div style={cardStyle}>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '10px',
                marginBottom: '12px',
              }}
            >
              <div>
                <h2 style={{ margin: 0, fontSize: '18px', color: theme.primaryTitle }}>
                  สรุปย้อนหลังการปิดยอดและการโอนเงิน (เห็นทั้งสองฝ่าย)
                </h2>
                <div style={{ fontSize: '12px', color: theme.muted }}>
                  แสดงวันที่ปิดยอด ยอดขายรวม ส่วนแบ่งร้าน ส่วนแบ่ง The Animal ยอดรวมความเสียหาย และยอดโอน
                </div>
              </div>

              {isAnimalOwner && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
                  <select
                    value={historyLocationFilter}
                    onChange={(e) => setHistoryLocationFilter(e.target.value)}
                    style={inputStyle}
                  >
                    <option value="all">ทุกร้าน / ทุกจุด</option>
                    {locations.map((loc) => (
                      <option key={loc.id} value={loc.id}>
                        {loc.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="date"
                    value={paidDateInput}
                    onChange={(e) => setPaidDateInput(e.target.value)}
                    style={inputStyle}
                  />
                  <input
                    type="number"
                    step="0.01"
                    placeholder="ยอดโอนจริง (ถ้าต่าง)"
                    value={paidAmountInput}
                    onChange={(e) => setPaidAmountInput(e.target.value)}
                    style={{ ...inputStyle, width: '130px' }}
                  />
                </div>
              )}
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table width="100%" cellPadding="8" style={{ borderCollapse: 'collapse', fontSize: '13px' }}>
                <thead>
                  <tr
                    style={{
                      backgroundColor: theme.tableHeadBg,
                      borderBottom: `1.5px solid ${theme.accentBorder}`,
                      textAlign: 'left',
                      color: theme.secondaryTitle,
                    }}
                  >
                    <th>วันที่ปิดยอด</th>
                    <th>ร้าน / จุดฝากขาย</th>
                    <th style={{ textAlign: 'right' }}>ยอดขายรวม</th>
                    <th style={{ textAlign: 'right' }}>ส่วนแบ่งร้าน</th>
                    <th style={{ textAlign: 'right' }}>ส่วนแบ่ง Animal</th>
                    <th style={{ textAlign: 'right' }}>รวมความเสียหาย</th>
                    <th style={{ textAlign: 'right' }}>ยอดโอนสุทธิ / โอนจริง</th>
                    <th>สถานะการโอน</th>
                    {isAnimalOwner && <th>จัดการโอน</th>}
                  </tr>
                </thead>
                <tbody>
                  {filteredBatches.map((b) => {
                    const loc = locationMap[b.location_id];
                    const effectivePaidOrNet =
                      b.paid_amount !== null && b.paid_amount !== undefined
                        ? Number(b.paid_amount)
                        : Number(b.net_transfer_amount || 0);

                    return (
                      <tr key={b.id} style={{ borderBottom: `1px solid ${theme.border}` }}>
                        <td>
                          <strong>{b.settled_date}</strong>
                          {b.period_label && (
                            <div style={{ fontSize: '11px', color: theme.muted }}>{b.period_label}</div>
                          )}
                        </td>
                        <td>{loc?.name || '-'}</td>
                        <td style={{ textAlign: 'right' }}>{fmtMoney(b.gross_sales)}</td>
                        <td style={{ textAlign: 'right', color: theme.muted }}>{fmtMoney(b.shop_share_amount)}</td>
                        <td style={{ textAlign: 'right' }}>{fmtMoney(b.animal_share_amount)}</td>
                        <td style={{ textAlign: 'right', color: theme.dangerText }}>
                          {fmtMoney(b.damage_loss_amount)}
                        </td>
                        <td style={{ textAlign: 'right', fontWeight: 700, color: theme.primaryTitle }}>
                          {fmtMoney(effectivePaidOrNet)}
                        </td>
                        <td>
                          {b.status === 'paid' ? (
                            <span style={{ color: theme.successText, fontWeight: 700 }}>
                              โอนแล้ว ({b.paid_date || '-'})
                            </span>
                          ) : (
                            <span style={{ color: theme.secondaryTitle }}>รอโอน / ส่งยอดแล้ว</span>
                          )}
                          {b.note && (
                            <div style={{ fontSize: '11px', color: theme.muted }}>{b.note}</div>
                          )}
                        </td>
                        {isAnimalOwner && (
                          <td>
                            {b.status !== 'paid' ? (
                              <button
                                type="button"
                                onClick={() => handleMarkPaid(b)}
                                style={btnSecondary}
                              >
                                ยืนยันโอนแล้ว
                              </button>
                            ) : (
                              <span style={{ fontSize: '12px', color: theme.muted }}>ครบถ้วน</span>
                            )}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                  {filteredBatches.length === 0 && (
                    <tr>
                      <td colSpan={isAnimalOwner ? 9 : 8} style={{ textAlign: 'center', padding: '18px', color: theme.muted }}>
                        ยังไม่มีประวัติการปิดยอดและการโอนเงิน
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {!loading && activeTab === 'locations' && isAnimalOwner && (
          <div style={cardStyle}>
            <h2 style={{ marginTop: 0, fontSize: '18px', color: theme.primaryTitle }}>
              จัดการร้าน / จุดฝากขาย
            </h2>
            <form
              onSubmit={handleCreateLocation}
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
                gap: '8px',
                marginBottom: '14px',
              }}
            >
              <input
                placeholder="รหัส เช่น ART-02"
                value={locForm.code}
                onChange={(e) => setLocForm({ ...locForm, code: e.target.value })}
                style={inputStyle}
              />
              <input
                placeholder="ชื่อร้าน / จุดฝากขาย *"
                value={locForm.name}
                onChange={(e) => setLocForm({ ...locForm, name: e.target.value })}
                style={inputStyle}
              />
              <select
                value={locForm.location_type}
                onChange={(e) => setLocForm({ ...locForm, location_type: e.target.value })}
                style={inputStyle}
              >
                <option value="consignment">ร้านฝากขาย (consignment)</option>
                <option value="store">หน้าร้าน/สาขา (store)</option>
              </select>
              <input
                type="number"
                step="0.01"
                placeholder="ส่วนแบ่งร้าน (%)"
                value={locForm.commission_rate}
                onChange={(e) => setLocForm({ ...locForm, commission_rate: e.target.value })}
                style={inputStyle}
              />
              <input
                placeholder="ผู้ติดต่อ / หมายเหตุ"
                value={locForm.contact_info}
                onChange={(e) => setLocForm({ ...locForm, contact_info: e.target.value })}
                style={inputStyle}
              />
              <button type="submit" style={btnPrimary}>
                เพิ่มร้าน
              </button>
            </form>

            <table width="100%" cellPadding="8" style={{ borderCollapse: 'collapse', fontSize: '13px' }}>
              <thead>
                <tr style={{ backgroundColor: theme.tableHeadBg, borderBottom: `1.5px solid ${theme.accentBorder}`, textAlign: 'left' }}>
                  <th>รหัส</th>
                  <th>ชื่อร้าน</th>
                  <th>ประเภท</th>
                  <th style={{ textAlign: 'right' }}>ส่วนแบ่งร้าน (%)</th>
                  <th>หมายเหตุ</th>
                </tr>
              </thead>
              <tbody>
                {locations.map((loc) => (
                  <tr key={loc.id} style={{ borderBottom: `1px solid ${theme.border}` }}>
                    <td>{loc.code || '-'}</td>
                    <td><strong>{loc.name}</strong></td>
                    <td>{loc.location_type === 'consignment' ? 'ร้านฝากขาย' : 'หน้าร้าน/สาขา'}</td>
                    <td style={{ textAlign: 'right' }}>{fmtMoney(loc.commission_rate)}%</td>
                    <td style={{ color: theme.muted }}>{loc.contact_info || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!loading && activeTab === 'products' && isAnimalOwner && (
          <div style={cardStyle}>
            <h2 style={{ marginTop: 0, fontSize: '18px', color: theme.primaryTitle }}>
              จัดการสินค้า SKU
            </h2>
            <form
              onSubmit={handleCreateProduct}
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                gap: '8px',
                marginBottom: '14px',
              }}
            >
              <input
                placeholder="รหัส SKU"
                value={prodForm.sku}
                onChange={(e) => setProdForm({ ...prodForm, sku: e.target.value })}
                style={inputStyle}
              />
              <input
                placeholder="ชื่อสินค้า *"
                value={prodForm.name}
                onChange={(e) => setProdForm({ ...prodForm, name: e.target.value })}
                style={inputStyle}
              />
              <input
                placeholder="หมวดหมู่"
                value={prodForm.category}
                onChange={(e) => setProdForm({ ...prodForm, category: e.target.value })}
                style={inputStyle}
              />
              <input
                type="number"
                step="0.01"
                placeholder="ราคาขาย"
                value={prodForm.unit_price}
                onChange={(e) => setProdForm({ ...prodForm, unit_price: e.target.value })}
                style={inputStyle}
              />
              <input
                placeholder="หมายเหตุ"
                value={prodForm.note}
                onChange={(e) => setProdForm({ ...prodForm, note: e.target.value })}
                style={inputStyle}
              />
              <button type="submit" style={btnPrimary}>
                เพิ่มสินค้า
              </button>
            </form>

            <table width="100%" cellPadding="8" style={{ borderCollapse: 'collapse', fontSize: '13px' }}>
              <thead>
                <tr style={{ backgroundColor: theme.tableHeadBg, borderBottom: `1.5px solid ${theme.accentBorder}`, textAlign: 'left' }}>
                  <th>SKU</th>
                  <th>ชื่อสินค้า</th>
                  <th>หมวดหมู่</th>
                  <th style={{ textAlign: 'right' }}>ราคาขาย</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p.id} style={{ borderBottom: `1px solid ${theme.border}` }}>
                    <td>{p.sku || '-'}</td>
                    <td><strong>{p.name}</strong></td>
                    <td>{p.category || '-'}</td>
                    <td style={{ textAlign: 'right' }}>{fmtMoney(p.unit_price)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!loading && activeTab === 'users' && isAnimalOwner && (
          <div style={cardStyle}>
            <h2 style={{ marginTop: 0, fontSize: '18px', color: theme.primaryTitle }}>
              จัดการผู้ใช้งานและ Role
            </h2>
            <form
              onSubmit={handleCreateUser}
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                gap: '8px',
                marginBottom: '14px',
              }}
            >
              <input
                placeholder="ชื่อผู้ใช้งาน *"
                value={userForm.full_name}
                onChange={(e) => setUserForm({ ...userForm, full_name: e.target.value })}
                style={inputStyle}
              />
              <input
                placeholder="username"
                value={userForm.username}
                onChange={(e) => setUserForm({ ...userForm, username: e.target.value })}
                style={inputStyle}
              />
              <input
                placeholder="รหัสผ่าน / access code"
                value={userForm.access_code}
                onChange={(e) => setUserForm({ ...userForm, access_code: e.target.value })}
                style={inputStyle}
              />
              <select
                value={userForm.role}
                onChange={(e) => setUserForm({ ...userForm, role: e.target.value })}
                style={inputStyle}
              >
                <option value="staff">ร้านรับฝาก (staff)</option>
                <option value="owner">The Animal (owner)</option>
              </select>
              <select
                value={userForm.assigned_location_id}
                onChange={(e) => setUserForm({ ...userForm, assigned_location_id: e.target.value })}
                style={inputStyle}
              >
                <option value="">-- ผูกร้านรับฝาก --</option>
                {locations.map((loc) => (
                  <option key={loc.id} value={loc.id}>
                    {loc.name}
                  </option>
                ))}
              </select>
              <button type="submit" style={btnPrimary}>
                เพิ่มผู้ใช้
              </button>
            </form>

            <table width="100%" cellPadding="8" style={{ borderCollapse: 'collapse', fontSize: '13px' }}>
              <thead>
                <tr style={{ backgroundColor: theme.tableHeadBg, borderBottom: `1.5px solid ${theme.accentBorder}`, textAlign: 'left' }}>
                  <th>ชื่อ</th>
                  <th>Username</th>
                  <th>Role</th>
                  <th>ร้านที่ผูกไว้</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id} style={{ borderBottom: `1px solid ${theme.border}` }}>
                    <td><strong>{u.full_name}</strong></td>
                    <td>{u.username || '-'}</td>
                    <td>{u.role === 'owner' ? 'The Animal (owner)' : 'ร้านรับฝาก (staff)'}</td>
                    <td>{u.assigned_location_id ? locationMap[u.assigned_location_id]?.name || '-' : 'ทุกร้าน'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}