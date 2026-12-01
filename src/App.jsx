import { useEffect, useMemo, useState } from 'react';
import { supabase } from './lib/supabaseClient';

const emptyLocation = {
  code: '',
  name: '',
  location_type: 'store',
  contact_info: '',
  is_active: true,
};

const emptyProduct = {
  sku: '',
  name: '',
  category: '',
  unit_price: '',
  note: '',
  is_active: true,
};

const emptyUser = {
  full_name: '',
  role: 'staff',
  assigned_location_id: '',
  is_active: true,
};

const palette = {
  pageBg: '#f6faf5',
  cardBg: '#ffffff',
  softBg: '#fdf8f3',
  border: '#d8cbb8',
  text: '#1f2937',
  muted: '#4b5563',
  woodDark: '#5c3419',
  woodMain: '#7c4a27',
  redAccent: '#c92a2a',
  greenDark: '#235a32',
  greenSoft: '#e7f3ea',
  dangerBg: '#fff5f5',
  dangerBorder: '#ffa8a8',
  dangerText: '#b91c1c',
  successBg: '#ebfbee',
  successBorder: '#8ce99a',
  successText: '#1b5e20',
};

export default function App() {
  const [activeTab, setActiveTab] = useState('locations');
  const [locations, setLocations] = useState([]);
  const [products, setProducts] = useState([]);
  const [users, setUsers] = useState([]);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [loading, setLoading] = useState(true);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const [locForm, setLocForm] = useState(emptyLocation);
  const [editingLocId, setEditingLocId] = useState(null);

  const [prodForm, setProdForm] = useState(emptyProduct);
  const [editingProdId, setEditingProdId] = useState(null);

  const [userForm, setUserForm] = useState(emptyUser);
  const [editingUserId, setEditingUserId] = useState(null);

  async function loadAllData() {
    setLoading(true);
    setErrorMsg('');

    const [locRes, prodRes, userRes] = await Promise.all([
      supabase.from('locations').select('*').order('created_at', { ascending: true }),
      supabase.from('products').select('*').order('created_at', { ascending: true }),
      supabase.from('app_users').select('*').order('created_at', { ascending: true }),
    ]);

    if (locRes.error || prodRes.error || userRes.error) {
      setErrorMsg(
        locRes.error?.message ||
          prodRes.error?.message ||
          userRes.error?.message ||
          'โหลดข้อมูลไม่สำเร็จ'
      );
      setLoading(false);
      return;
    }

    const loadedUsers = userRes.data || [];
    setLocations(locRes.data || []);
    setProducts(prodRes.data || []);
    setUsers(loadedUsers);

    setSelectedUserId((prev) => {
      if (prev && loadedUsers.some((u) => u.id === prev)) return prev;
      const owner = loadedUsers.find((u) => u.role === 'owner');
      return owner ? owner.id : loadedUsers[0]?.id || '';
    });

    setLoading(false);
  }

  useEffect(() => {
    loadAllData();
  }, []);

  const currentUser = useMemo(
    () => users.find((u) => u.id === selectedUserId) || null,
    [users, selectedUserId]
  );

  const isOwner = currentUser?.role === 'owner';

  const locationMap = useMemo(() => {
    const map = {};
    locations.forEach((loc) => {
      map[loc.id] = loc.name;
    });
    return map;
  }, [locations]);

  function notify(msg) {
    setStatusMsg(msg);
    setErrorMsg('');
    setTimeout(() => {
      setStatusMsg('');
    }, 3000);
  }

  // --- CRUD: Locations ---
  async function handleSaveLocation(e) {
    e.preventDefault();
    if (!locForm.name.trim()) {
      setErrorMsg('กรุณากรอกชื่อสาขาหรือจุดฝากขาย');
      return;
    }

    const payload = {
      code: locForm.code.trim() || null,
      name: locForm.name.trim(),
      location_type: locForm.location_type,
      contact_info: locForm.contact_info.trim() || null,
      is_active: Boolean(locForm.is_active),
    };

    const res = editingLocId
      ? await supabase.from('locations').update(payload).eq('id', editingLocId)
      : await supabase.from('locations').insert([payload]);

    if (res.error) {
      setErrorMsg(res.error.message);
      return;
    }

    setLocForm(emptyLocation);
    setEditingLocId(null);
    notify(editingLocId ? 'อัปเดตข้อมูลสถานที่แล้ว' : 'เพิ่มสถานที่ใหม่แล้ว');
    await loadAllData();
  }

  function startEditLocation(item) {
    setEditingLocId(item.id);
    setLocForm({
      code: item.code || '',
      name: item.name || '',
      location_type: item.location_type || 'store',
      contact_info: item.contact_info || '',
      is_active: item.is_active ?? true,
    });
  }

  async function handleDeleteLocation(id) {
    if (!isOwner) return;
    const { error } = await supabase.from('locations').delete().eq('id', id);
    if (error) {
      setErrorMsg(error.message);
      return;
    }
    notify('ลบสถานที่เรียบร้อยแล้ว');
    await loadAllData();
  }

  // --- CRUD: Products ---
  async function handleSaveProduct(e) {
    e.preventDefault();
    if (!prodForm.name.trim()) {
      setErrorMsg('กรุณากรอกชื่อสินค้า');
      return;
    }

    const parsedPrice = Number(prodForm.unit_price);
    const payload = {
      sku: prodForm.sku.trim() || null,
      name: prodForm.name.trim(),
      category: prodForm.category.trim() || null,
      unit_price: Number.isNaN(parsedPrice) ? 0 : parsedPrice,
      note: prodForm.note.trim() || null,
      is_active: Boolean(prodForm.is_active),
    };

    const res = editingProdId
      ? await supabase.from('products').update(payload).eq('id', editingProdId)
      : await supabase.from('products').insert([payload]);

    if (res.error) {
      setErrorMsg(res.error.message);
      return;
    }

    setProdForm(emptyProduct);
    setEditingProdId(null);
    notify(editingProdId ? 'อัปเดตข้อมูลสินค้าแล้ว' : 'เพิ่มสินค้าใหม่แล้ว');
    await loadAllData();
  }

  function startEditProduct(item) {
    setEditingProdId(item.id);
    setProdForm({
      sku: item.sku || '',
      name: item.name || '',
      category: item.category || '',
      unit_price: item.unit_price ?? '',
      note: item.note || '',
      is_active: item.is_active ?? true,
    });
  }

  async function handleDeleteProduct(id) {
    if (!isOwner) return;
    const { error } = await supabase.from('products').delete().eq('id', id);
    if (error) {
      setErrorMsg(error.message);
      return;
    }
    notify('ลบสินค้าเรียบร้อยแล้ว');
    await loadAllData();
  }

  // --- CRUD: App Users ---
  async function handleSaveUser(e) {
    e.preventDefault();
    if (!isOwner) {
      setErrorMsg('สิทธิ์พนักงาน (staff) ไม่สามารถจัดการผู้ใช้งานได้');
      return;
    }
    if (!userForm.full_name.trim()) {
      setErrorMsg('กรุณากรอกชื่อผู้ใช้งาน');
      return;
    }

    const payload = {
      full_name: userForm.full_name.trim(),
      role: userForm.role,
      assigned_location_id: userForm.assigned_location_id || null,
      is_active: Boolean(userForm.is_active),
    };

    const res = editingUserId
      ? await supabase.from('app_users').update(payload).eq('id', editingUserId)
      : await supabase.from('app_users').insert([payload]);

    if (res.error) {
      setErrorMsg(res.error.message);
      return;
    }

    setUserForm(emptyUser);
    setEditingUserId(null);
    notify(editingUserId ? 'อัปเดตข้อมูลผู้ใช้งานแล้ว' : 'เพิ่มผู้ใช้งานใหม่แล้ว');
    await loadAllData();
  }

  function startEditUser(item) {
    setEditingUserId(item.id);
    setUserForm({
      full_name: item.full_name || '',
      role: item.role || 'staff',
      assigned_location_id: item.assigned_location_id || '',
      is_active: item.is_active ?? true,
    });
  }

  async function handleDeleteUser(id) {
    if (!isOwner) return;
    const { error } = await supabase.from('app_users').delete().eq('id', id);
    if (error) {
      setErrorMsg(error.message);
      return;
    }
    notify('ลบผู้ใช้งานเรียบร้อยแล้ว');
    await loadAllData();
  }

  const cardStyle = {
    backgroundColor: palette.cardBg,
    color: palette.text,
    border: `1.5px solid ${palette.border}`,
    borderRadius: '12px',
    padding: '18px',
    marginBottom: '16px',
    boxShadow: '0 2px 6px rgba(92, 52, 25, 0.06)',
  };

  const inputStyle = {
    padding: '9px 11px',
    borderRadius: '8px',
    border: `1px solid ${palette.border}`,
    backgroundColor: '#ffffff',
    color: palette.text,
    fontSize: '14px',
  };

  const btnPrimary = {
    padding: '9px 15px',
    borderRadius: '8px',
    border: 'none',
    backgroundColor: palette.woodMain,
    color: '#ffffff',
    fontWeight: 600,
    cursor: 'pointer',
    fontSize: '14px',
  };

  const btnSecondary = {
    padding: '6px 11px',
    borderRadius: '6px',
    border: `1px solid ${palette.border}`,
    backgroundColor: palette.softBg,
    color: palette.woodDark,
    fontWeight: 600,
    cursor: 'pointer',
    fontSize: '13px',
  };

  const btnDanger = {
    padding: '6px 11px',
    borderRadius: '6px',
    border: `1px solid ${palette.dangerBorder}`,
    backgroundColor: palette.dangerBg,
    color: palette.dangerText,
    fontWeight: 600,
    cursor: 'pointer',
    fontSize: '13px',
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: palette.pageBg,
        color: palette.text,
        padding: '24px 16px',
        fontFamily: 'system-ui, -apple-system, sans-serif',
      }}
    >
      <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
        <div
          style={{
            ...cardStyle,
            backgroundColor: palette.softBg,
            border: `2px solid ${palette.woodMain}`,
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '14px',
          }}
        >
          <div>
            <div style={{ fontSize: '12px', fontWeight: 700, color: palette.greenDark, letterSpacing: '0.4px' }}>
              HANDMADE LEATHER & SOUVENIRS • HUA HIN
            </div>
            <h1 style={{ margin: '2px 0 4px', fontSize: '26px', color: palette.redAccent }}>
              The Animal <span style={{ color: palette.woodDark, fontSize: '20px' }}>— โครงระบบเบื้องต้น (เฟส 1)</span>
            </h1>
            <p style={{ margin: 0, color: palette.muted, fontSize: '14px' }}>
              สาขาและจุดฝากขาย • สินค้าของที่ระลึก • ผู้ใช้งานและ Role
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <label htmlFor="role-switcher" style={{ fontSize: '14px', fontWeight: 700, color: palette.woodDark }}>
              มุมมองผู้ใช้งาน:
            </label>
            <select
              id="role-switcher"
              value={selectedUserId}
              onChange={(e) => setSelectedUserId(e.target.value)}
              style={inputStyle}
            >
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.full_name} ({u.role === 'owner' ? 'เจ้าของ/ผู้ดูแล' : 'พนักงาน'})
                </option>
              ))}
            </select>
          </div>
        </div>

        {currentUser && (
          <div
            style={{
              ...cardStyle,
              backgroundColor: palette.greenSoft,
              borderColor: '#9fd3ac',
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '8px',
              fontSize: '14px',
              color: palette.greenDark,
            }}
          >
            <span>
              ผู้ใช้งานปัจจุบัน: <strong>{currentUser.full_name}</strong> — สิทธิ์:{' '}
              <strong>{isOwner ? 'Owner (จัดการได้ทุกส่วน)' : 'Staff (เพิ่ม/แก้ไขสถานที่และสินค้าได้)'}</strong>
            </span>
            <span style={{ color: palette.woodDark, fontWeight: 600 }}>
              เฟส 2: นับสต็อก & บันทึกการขาย (รอต่อยอด)
            </span>
          </div>
        )}

        {statusMsg && (
          <div
            style={{
              ...cardStyle,
              backgroundColor: palette.successBg,
              borderColor: palette.successBorder,
              color: palette.successText,
              fontWeight: 600,
            }}
          >
            {statusMsg}
          </div>
        )}

        {errorMsg && (
          <div
            style={{
              ...cardStyle,
              backgroundColor: palette.dangerBg,
              borderColor: palette.dangerBorder,
              color: palette.dangerText,
              fontWeight: 600,
            }}
          >
            {errorMsg}
          </div>
        )}

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '16px' }}>
          <button
            type="button"
            onClick={() => setActiveTab('locations')}
            style={{
              ...btnPrimary,
              backgroundColor: activeTab === 'locations' ? palette.woodMain : '#ffffff',
              color: activeTab === 'locations' ? '#ffffff' : palette.woodDark,
              border: `1.5px solid ${palette.woodMain}`,
            }}
          >
            สาขาและจุดฝากขาย ({locations.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('products')}
            style={{
              ...btnPrimary,
              backgroundColor: activeTab === 'products' ? palette.woodMain : '#ffffff',
              color: activeTab === 'products' ? '#ffffff' : palette.woodDark,
              border: `1.5px solid ${palette.woodMain}`,
            }}
          >
            สินค้า SKU ({products.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('users')}
            style={{
              ...btnPrimary,
              backgroundColor: activeTab === 'users' ? palette.woodMain : '#ffffff',
              color: activeTab === 'users' ? '#ffffff' : palette.woodDark,
              border: `1.5px solid ${palette.woodMain}`,
            }}
          >
            ผู้ใช้งานและ Role ({users.length})
          </button>
        </div>

        {loading ? <div style={cardStyle}>กำลังโหลดข้อมูลจาก Supabase...</div> : null}

        {!loading && activeTab === 'locations' && (
          <div style={cardStyle}>
            <h2 style={{ marginTop: 0, marginBottom: '12px', fontSize: '18px', color: palette.woodDark }}>
              {editingLocId ? 'แก้ไขสาขา / จุดฝากขาย' : 'เพิ่มสาขา / จุดฝากขาย'}
            </h2>
            <form
              onSubmit={handleSaveLocation}
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                gap: '10px',
                marginBottom: '18px',
              }}
            >
              <input
                placeholder="รหัส เช่น HH-01, ART-01"
                value={locForm.code}
                onChange={(e) => setLocForm({ ...locForm, code: e.target.value })}
                style={inputStyle}
              />
              <input
                placeholder="ชื่อสถานที่ เช่น หน้าร้านหัวหิน, บ้านศิลปิน *"
                value={locForm.name}
                onChange={(e) => setLocForm({ ...locForm, name: e.target.value })}
                style={inputStyle}
              />
              <select
                value={locForm.location_type}
                onChange={(e) => setLocForm({ ...locForm, location_type: e.target.value })}
                style={inputStyle}
              >
                <option value="store">หน้าร้าน / สาขา (store)</option>
                <option value="consignment">จุดฝากขาย (consignment)</option>
              </select>
              <input
                placeholder="ผู้ดูแล / เบอร์ติดต่อ / หมายเหตุ"
                value={locForm.contact_info}
                onChange={(e) => setLocForm({ ...locForm, contact_info: e.target.value })}
                style={inputStyle}
              />
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <button type="submit" style={btnPrimary}>
                  {editingLocId ? 'บันทึกการแก้ไข' : 'เพิ่มสถานที่'}
                </button>
                {editingLocId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingLocId(null);
                      setLocForm(emptyLocation);
                    }}
                    style={btnSecondary}
                  >
                    ยกเลิก
                  </button>
                )}
              </div>
            </form>

            <div style={{ overflowX: 'auto' }}>
              <table width="100%" cellPadding="10" style={{ borderCollapse: 'collapse', fontSize: '14px' }}>
                <thead>
                  <tr style={{ backgroundColor: palette.softBg, borderBottom: `2px solid ${palette.border}`, textAlign: 'left', color: palette.woodDark }}>
                    <th>รหัส</th>
                    <th>ชื่อสถานที่</th>
                    <th>ประเภท</th>
                    <th>ผู้ดูแล / หมายเหตุ</th>
                    <th>จัดการ</th>
                  </tr>
                </thead>
                <tbody>
                  {locations.map((loc) => (
                    <tr key={loc.id} style={{ borderBottom: `1px solid ${palette.border}` }}>
                      <td>{loc.code || '-'}</td>
                      <td style={{ fontWeight: 700, color: palette.text }}>{loc.name}</td>
                      <td>
                        <span
                          style={{
                            padding: '3px 8px',
                            borderRadius: '999px',
                            fontSize: '12px',
                            fontWeight: 600,
                            backgroundColor: loc.location_type === 'consignment' ? palette.softBg : palette.greenSoft,
                            color: loc.location_type === 'consignment' ? palette.woodMain : palette.greenDark,
                          }}
                        >
                          {loc.location_type === 'consignment' ? 'จุดฝากขาย' : 'หน้าร้าน/สาขา'}
                        </span>
                      </td>
                      <td style={{ color: palette.muted }}>{loc.contact_info || '-'}</td>
                      <td style={{ whiteSpace: 'nowrap' }}>
                        <button
                          type="button"
                          onClick={() => startEditLocation(loc)}
                          style={{ ...btnSecondary, marginRight: '6px' }}
                        >
                          แก้ไข
                        </button>
                        {isOwner && (
                          <button type="button" onClick={() => handleDeleteLocation(loc.id)} style={btnDanger}>
                            ลบ
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {!loading && activeTab === 'products' && (
          <div style={cardStyle}>
            <h2 style={{ marginTop: 0, marginBottom: '12px', fontSize: '18px', color: palette.woodDark }}>
              {editingProdId ? 'แก้ไขสินค้าของที่ระลึก' : 'เพิ่มสินค้าของที่ระลึก (SKU)'}
            </h2>
            <form
              onSubmit={handleSaveProduct}
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
                gap: '10px',
                marginBottom: '18px',
              }}
            >
              <input
                placeholder="รหัส SKU เช่น KEY-001"
                value={prodForm.sku}
                onChange={(e) => setProdForm({ ...prodForm, sku: e.target.value })}
                style={inputStyle}
              />
              <input
                placeholder="ชื่อสินค้า เช่น พวงกุญแจ, แก้วเป่า *"
                value={prodForm.name}
                onChange={(e) => setProdForm({ ...prodForm, name: e.target.value })}
                style={inputStyle}
              />
              <input
                placeholder="หมวดหมู่ เช่น พวงกุญแจ, นาฬิกา, แก้วเป่า"
                value={prodForm.category}
                onChange={(e) => setProdForm({ ...prodForm, category: e.target.value })}
                style={inputStyle}
              />
              <input
                type="number"
                step="0.01"
                placeholder="ราคาขาย (บาท)"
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
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <button type="submit" style={btnPrimary}>
                  {editingProdId ? 'บันทึกการแก้ไข' : 'เพิ่มสินค้า'}
                </button>
                {editingProdId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingProdId(null);
                      setProdForm(emptyProduct);
                    }}
                    style={btnSecondary}
                  >
                    ยกเลิก
                  </button>
                )}
              </div>
            </form>

            <div style={{ overflowX: 'auto' }}>
              <table width="100%" cellPadding="10" style={{ borderCollapse: 'collapse', fontSize: '14px' }}>
                <thead>
                  <tr style={{ backgroundColor: palette.softBg, borderBottom: `2px solid ${palette.border}`, textAlign: 'left', color: palette.woodDark }}>
                    <th>SKU</th>
                    <th>ชื่อสินค้า</th>
                    <th>หมวดหมู่</th>
                    <th>ราคาขาย</th>
                    <th>หมายเหตุ</th>
                    <th>จัดการ</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((prod) => (
                    <tr key={prod.id} style={{ borderBottom: `1px solid ${palette.border}` }}>
                      <td>{prod.sku || '-'}</td>
                      <td style={{ fontWeight: 700, color: palette.text }}>{prod.name}</td>
                      <td>{prod.category || '-'}</td>
                      <td style={{ fontWeight: 600, color: palette.greenDark }}>
                        {Number(prod.unit_price || 0).toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                      </td>
                      <td style={{ color: palette.muted }}>{prod.note || '-'}</td>
                      <td style={{ whiteSpace: 'nowrap' }}>
                        <button
                          type="button"
                          onClick={() => startEditProduct(prod)}
                          style={{ ...btnSecondary, marginRight: '6px' }}
                        >
                          แก้ไข
                        </button>
                        {isOwner && (
                          <button type="button" onClick={() => handleDeleteProduct(prod.id)} style={btnDanger}>
                            ลบ
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {!loading && activeTab === 'users' && (
          <div style={cardStyle}>
            <h2 style={{ marginTop: 0, marginBottom: '12px', fontSize: '18px', color: palette.woodDark }}>
              {editingUserId ? 'แก้ไขผู้ใช้งานและ Role' : 'เพิ่มผู้ใช้งานและ Role'}
            </h2>
            {!isOwner ? (
              <p style={{ color: palette.muted, fontSize: '14px' }}>
                เปลี่ยนมุมมองผู้ใช้งานด้านบนเป็น <strong>เจ้าของ/ผู้ดูแล (owner)</strong> เพื่อเพิ่ม แก้ไข หรือลบผู้ใช้งานครับ
              </p>
            ) : (
              <form
                onSubmit={handleSaveUser}
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                  gap: '10px',
                  marginBottom: '18px',
                }}
              >
                <input
                  placeholder="ชื่อผู้ใช้งาน *"
                  value={userForm.full_name}
                  onChange={(e) => setUserForm({ ...userForm, full_name: e.target.value })}
                  style={inputStyle}
                />
                <select
                  value={userForm.role}
                  onChange={(e) => setUserForm({ ...userForm, role: e.target.value })}
                  style={inputStyle}
                >
                  <option value="staff">พนักงาน (staff)</option>
                  <option value="owner">เจ้าของ/ผู้ดูแล (owner)</option>
                </select>
                <select
                  value={userForm.assigned_location_id}
                  onChange={(e) => setUserForm({ ...userForm, assigned_location_id: e.target.value })}
                  style={inputStyle}
                >
                  <option value="">ไม่ระบุสาขาประจำ / ทุกสาขา</option>
                  {locations.map((loc) => (
                    <option key={loc.id} value={loc.id}>
                      {loc.name}
                    </option>
                  ))}
                </select>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <button type="submit" style={btnPrimary}>
                    {editingUserId ? 'บันทึกการแก้ไข' : 'เพิ่มผู้ใช้งาน'}
                  </button>
                  {editingUserId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingUserId(null);
                        setUserForm(emptyUser);
                      }}
                      style={btnSecondary}
                    >
                      ยกเลิก
                    </button>
                  )}
                </div>
              </form>
            )}

            <div style={{ overflowX: 'auto' }}>
              <table width="100%" cellPadding="10" style={{ borderCollapse: 'collapse', fontSize: '14px' }}>
                <thead>
                  <tr style={{ backgroundColor: palette.softBg, borderBottom: `2px solid ${palette.border}`, textAlign: 'left', color: palette.woodDark }}>
                    <th>ชื่อผู้ใช้งาน</th>
                    <th>Role</th>
                    <th>สาขา / จุดที่รับผิดชอบ</th>
                    <th>จัดการ</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id} style={{ borderBottom: `1px solid ${palette.border}` }}>
                      <td style={{ fontWeight: 700, color: palette.text }}>{u.full_name}</td>
                      <td>{u.role === 'owner' ? 'เจ้าของ/ผู้ดูแล (owner)' : 'พนักงาน (staff)'}</td>
                      <td style={{ color: palette.muted }}>
                        {u.assigned_location_id ? locationMap[u.assigned_location_id] || '-' : 'ทุกจุด / ไม่ระบุ'}
                      </td>
                      <td style={{ whiteSpace: 'nowrap' }}>
                        {isOwner ? (
                          <>
                            <button
                              type="button"
                              onClick={() => startEditUser(u)}
                              style={{ ...btnSecondary, marginRight: '6px' }}
                            >
                              แก้ไข
                            </button>
                            <button type="button" onClick={() => handleDeleteUser(u.id)} style={btnDanger}>
                              ลบ
                            </button>
                          </>
                        ) : (
                          <span style={{ color: palette.muted }}>ดูได้อย่างเดียว</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}