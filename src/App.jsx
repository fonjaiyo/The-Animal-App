import React, { useEffect, useState } from 'react';
import { supabase } from './supabaseClient';

export default function App() {
  const [invoices, setInvoices] = useState([]);
  const [claims, setClaims] = useState([]);
  const [searchKey, setSearchKey] = useState('');
  const [selectedInvoice, setSelectedInvoice] = useState(null);

  // ฟอร์มคำขอเคลม
  const [issueDetail, setIssueDetail] = useState('');
  const [inspectionNote, setInspectionNote] = useState('');
  const [claimType, setClaimType] = useState('เปลี่ยนสินค้าใหม่');
  const [isSpecialCase, setIsSpecialCase] = useState(false);
  const [approverEmail, setApproverEmail] = useState('manager.sales@sys-demo.local');
  const [submitting, setSubmitting] = useState(false);

  // ข้อความสำเร็จ / แจ้งเตือน Copy
  const [toast, setToast] = useState('');

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const fetchData = async () => {
    const { data: invData } = await supabase
      .from('invoices')
      .select('*')
      .order('invoice_no', { ascending: true });

    const { data: claimData } = await supabase
      .from('claim_requests')
      .select(`
        *,
        invoices (invoice_no, customer_name, customer_tier, product_name, delivery_date, warranty_days),
        claim_logs (id, action_by, action, comment, created_at)
      `)
      .order('created_at', { ascending: false });

    if (invData) {
      setInvoices(invData);
      if (!selectedInvoice && invData.length > 0) {
        setSelectedInvoice(invData[0]);
      }
    }
    if (claimData) setClaims(claimData);
  };

  useEffect(() => {
    fetchData();
  }, []);

  // คำนวณอายุหลังส่งมอบและสถานะการรับประกัน
  const getWarrantyInfo = (inv) => {
    if (!inv) return null;
    const delivery = new Date(inv.delivery_date);
    const today = new Date();
    const diffTime = today.setHours(0, 0, 0, 0) - delivery.setHours(0, 0, 0, 0);
    const daysPassed = Math.max(0, Math.floor(diffTime / (1000 * 60 * 60 * 24)));
    const remainingDays = inv.warranty_days - daysPassed;
    const isWithinWarranty = remainingDays >= 0;

    return {
      daysPassed,
      remainingDays,
      isWithinWarranty,
    };
  };

  const warrantyInfo = getWarrantyInfo(selectedInvoice);

  // ค้นหา Invoice จากเลขที่หรือชื่อลูกค้า
  const handleSearch = (e) => {
    e.preventDefault();
    const q = searchKey.trim().toLowerCase();
    if (!q) return;
    const found = invoices.find(
      (i) =>
        i.invoice_no.toLowerCase().includes(q) ||
        i.customer_name.toLowerCase().includes(q)
    );
    if (found) {
      setSelectedInvoice(found);
      setIsSpecialCase(false);
      showToast(`พบข้อมูล Invoice: ${found.invoice_no}`);
    } else {
      showToast('ไม่พบ Invoice หรือชื่อลูกค้าที่ค้นหา');
    }
  };

  // สร้างข้อความสำหรับ Copy ไปวางใน LINE / Email
  const buildCopyText = (mode) => {
    if (!selectedInvoice) return '';
    if (mode === 'reject_template') {
      return [
        `เรียนลูกค้า (${selectedInvoice.customer_name})`,
        `อ้างอิง Invoice: ${selectedInvoice.invoice_no} | สินค้า: ${selectedInvoice.product_name}`,
        `วันที่ส่งมอบ: ${selectedInvoice.delivery_date} (ครบกำหนดรับประกัน ${selectedInvoice.warranty_days} วัน)`,
        `ขออภัยในความไม่สะดวก รายการดังกล่าวพ้นระยะเวลาการรับประกันตามเงื่อนไขที่ระบุในใบแจ้งหนี้แล้วครับ`,
      ].join('\n');
    }
    return [
      `[นัดหมายตรวจสอบเคลมสินค้า - SYS Demo]`,
      `ลูกค้า: ${selectedInvoice.customer_name} (${selectedInvoice.customer_tier})`,
      `Invoice: ${selectedInvoice.invoice_no} | สินค้า: ${selectedInvoice.product_name}`,
      `สถานะประกัน: ${warrantyInfo?.isWithinWarranty ? `อยู่ในประกัน (เหลือ ${warrantyInfo.remainingDays} วัน)` : `เกินประกัน ${Math.abs(warrantyInfo?.remainingDays || 0)} วัน (เคสพิเศษ)`}`,
      `อาการเบื้องต้น: ${issueDetail || '-'}`,
    ].join('\n');
  };

  const handleCopy = async (text, label) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast(`คัดลอก "${label}" แล้ว พร้อมวางใน LINE / Mail`);
    } catch {
      showToast('ไม่สามารถคัดลอกอัตโนมัติได้');
    }
  };

  // บันทึกคำขอเคลมเข้า Supabase
  const handleSubmitClaim = async (e) => {
    e.preventDefault();
    if (!selectedInvoice || !issueDetail.trim()) {
      showToast('กรุณากรอกรายละเอียดอาการ/ปัญหาของสินค้า');
      return;
    }

    // ถ้าอยู่นอกประกัน และไม่ได้เป็น VIP และไม่ได้ติ๊กขออนุมัติพิเศษ -> แนะนำให้ใช้ข้อความปฏิเสธ
    if (!warrantyInfo?.isWithinWarranty && !isSpecialCase) {
      showToast('รายการเกินระยะรับประกัน หากเป็นเคสพิเศษกรุณาติ๊ก "ขออนุมัติเป็นกรณีพิเศษ"');
      return;
    }

    setSubmitting(true);
    const claimNo = `CLM-${Date.now().toString().slice(-6)}`;

    const { data: inserted, error } = await supabase
      .from('claim_requests')
      .insert([
        {
          claim_no: claimNo,
          invoice_id: selectedInvoice.id,
          issue_detail: issueDetail.trim(),
          inspection_note: inspectionNote.trim() || null,
          claim_type: claimType,
          is_special_case: isSpecialCase,
          status: 'รออนุมัติ',
          approver_email: approverEmail.trim(),
        },
      ])
      .select()
      .single();

    if (error) {
      showToast(`บันทึกไม่สำเร็จ: ${error.message}`);
      setSubmitting(false);
      return;
    }

    await supabase.from('claim_logs').insert([
      {
        claim_id: inserted.id,
        action_by: 'เซลล์ผู้ยื่นเรื่อง',
        action: 'ส่งขออนุมัติ (จำลองส่ง Email แจ้งผู้อนุมัติ)',
        comment: `ส่งไปยัง ${approverEmail} | รูปแบบ: ${claimType}${isSpecialCase ? ' | เคสพิเศษ' : ''}`,
      },
    ]);

    setIssueDetail('');
    setInspectionNote('');
    setIsSpecialCase(false);
    setSubmitting(false);
    showToast(`สร้างคำขอ ${claimNo} และส่ง Workflow เรียบร้อย`);
    fetchData();
  };

  // ผู้อนุมัติ กดอนุมัติ / ไม่อนุมัติ
  const handleDecision = async (claim, decision) => {
    const note = prompt(
      decision === 'อนุมัติแล้ว'
        ? 'ระบุหมายเหตุการอนุมัติ (ถ้ามี):'
        : 'ระบุเหตุผลที่ไม่อนุมัติ:'
    );

    const { error } = await supabase
      .from('claim_requests')
      .update({ status: decision })
      .eq('id', claim.id);

    if (error) {
      showToast(`อัปเดตไม่สำเร็จ: ${error.message}`);
      return;
    }

    await supabase.from('claim_logs').insert([
      {
        claim_id: claim.id,
        action_by: 'หัวหน้าเซลล์ / ผู้จัดการ',
        action: decision,
        comment: note || '-',
      },
    ]);

    showToast(`อัปเดตสถานะ ${claim.claim_no} เป็น "${decision}" แล้ว`);
    fetchData();
  };

  return (
    <div style={{ maxWidth: 1120, margin: '0 auto', padding: 24, fontFamily: 'sans-serif', color: '#1e293b' }}>
      <header style={{ marginBottom: 24, borderBottom: '2px solid #e2e8f0', paddingBottom: 12 }}>
        <h1 style={{ margin: 0, fontSize: 24 }}>SYS Steel Claim & Warranty Workflow (Demo)</h1>
        <p style={{ margin: '4px 0 0', color: '#64748b' }}>
          ตรวจสอบกติการับประกันจาก Invoice • สร้างข้อความส่ง LINE/Mail • Workflow อนุมัติเคลมเหล็ก
        </p>
      </header>

      {toast && (
        <div
          style={{
            position: 'fixed',
            top: 16,
            right: 16,
            background: '#0f172a',
            color: '#fff',
            padding: '10px 16px',
            borderRadius: 8,
            zIndex: 99,
            boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
          }}
        >
          {toast}
        </div>
      )}

      {/* ส่วนที่ 1: ค้นหาและตรวจกติการับประกัน */}
      <section style={{ background: '#f8fafc', padding: 18, borderRadius: 10, border: '1px solid #e2e8f0', marginBottom: 24 }}>
        <h2 style={{ marginTop: 0, fontSize: 18 }}>1. ตรวจสอบกติการับประกันจาก Invoice</h2>

        <form onSubmit={handleSearch} style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
          <input
            type="text"
            placeholder="พิมพ์เลขที่ Invoice หรือชื่อลูกค้า เช่น INV-2026-001"
            value={searchKey}
            onChange={(e) => setSearchKey(e.target.value)}
            style={{ flex: 1, minWidth: 240, padding: '8px 12px', borderRadius: 6, border: '1px solid #cbd5e1' }}
          />
          <button type="submit" style={{ padding: '8px 16px', borderRadius: 6, border: 'none', background: '#2563eb', color: '#fff', cursor: 'pointer' }}>
            ค้นหา
          </button>
        </form>

        {/* ปุ่มเลือกเคสตัวอย่างด่วน */}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
          <span style={{ fontSize: 13, color: '#64748b', alignSelf: 'center' }}>เคสตัวอย่าง:</span>
          {invoices.map((inv) => (
            <button
              key={inv.id}
              type="button"
              onClick={() => {
                setSelectedInvoice(inv);
                setIsSpecialCase(false);
              }}
              style={{
                padding: '5px 10px',
                fontSize: 12,
                borderRadius: 6,
                border: selectedInvoice?.id === inv.id ? '2px solid #2563eb' : '1px solid #cbd5e1',
                background: selectedInvoice?.id === inv.id ? '#eff6ff' : '#fff',
                cursor: 'pointer',
              }}
            >
              {inv.invoice_no} ({inv.customer_tier})
            </button>
          ))}
        </div>

        {selectedInvoice && warrantyInfo && (
          <div style={{ background: '#fff', padding: 16, borderRadius: 8, border: '1px solid #e2e8f0' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
              <div>
                <strong>Invoice:</strong> {selectedInvoice.invoice_no} | <strong>ลูกค้า:</strong> {selectedInvoice.customer_name}{' '}
                <span
                  style={{
                    padding: '2px 8px',
                    borderRadius: 12,
                    fontSize: 12,
                    background: selectedInvoice.customer_tier === 'VIP' ? '#fef3c7' : '#e2e8f0',
                    color: selectedInvoice.customer_tier === 'VIP' ? '#92400e' : '#334155',
                  }}
                >
                  {selectedInvoice.customer_tier}
                </span>
                <div style={{ marginTop: 6 }}>
                  <strong>สินค้า:</strong> {selectedInvoice.product_name}
                </div>
                <div style={{ marginTop: 4, fontSize: 14, color: '#475569' }}>
                  <strong>วันที่ส่งมอบ:</strong> {selectedInvoice.delivery_date} | <strong>ผ่านไปแล้ว:</strong> {warrantyInfo.daysPassed} วัน |{' '}
                  <strong>เงื่อนไขรับประกัน:</strong> {selectedInvoice.warranty_days} วัน
                </div>
              </div>

              <div style={{ textAlign: 'right' }}>
                {warrantyInfo.isWithinWarranty ? (
                  <span style={{ background: '#dcfce7', color: '#166534', padding: '6px 12px', borderRadius: 8, fontWeight: 'bold' }}>
                    อยู่ในเงื่อนไขรับประกัน (เหลือ {warrantyInfo.remainingDays} วัน)
                  </span>
                ) : (
                  <span style={{ background: '#fee2e2', color: '#991b1b', padding: '6px 12px', borderRadius: 8, fontWeight: 'bold' }}>
                    พ้นระยะรับประกันแล้ว (เกินมา {Math.abs(warrantyInfo.remainingDays)} วัน)
                  </span>
                )}
              </div>
            </div>

            {/* ปุ่ม Copy ข้อความส่ง LINE / Mail */}
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 14, paddingTop: 12, borderTop: '1px dashed #cbd5e1' }}>
              <button
                type="button"
                onClick={() => handleCopy(buildCopyText('appointment'), 'ข้อความนัดหมายตรวจสอบ')}
                style={{ padding: '7px 12px', borderRadius: 6, border: '1px solid #0284c7', background: '#f0f9ff', color: '#0369a1', cursor: 'pointer' }}
              >
                Copy ข้อความนัดหมายตรวจ (LINE / Mail)
              </button>

              {!warrantyInfo.isWithinWarranty && (
                <button
                  type="button"
                  onClick={() => handleCopy(buildCopyText('reject_template'), 'ข้อความแจ้งปฏิเสธเคลม')}
                  style={{ padding: '7px 12px', borderRadius: 6, border: '1px solid #dc2626', background: '#fef2f2', color: '#b91c1c', cursor: 'pointer' }}
                >
                  Copy ข้อความแจ้งพ้นประกัน / ปฏิเสธ
                </button>
              )}
            </div>
          </div>
        )}
      </section>

      {/* ส่วนที่ 2: ฟอร์มสร้างคำขอเคลมและส่ง Workflow */}
      <section style={{ background: '#fff', padding: 18, borderRadius: 10, border: '1px solid #e2e8f0', marginBottom: 24 }}>
        <h2 style={{ marginTop: 0, fontSize: 18 }}>2. บันทึกคำขอเคลมและส่ง Workflow อนุมัติ</h2>

        <form onSubmit={handleSubmitClaim} style={{ display: 'grid', gap: 12 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
            <div>
              <label style={{ display: 'block', fontSize: 13, marginBottom: 4 }}>ประเภทการชดเชย / เคลม</label>
              <select
                value={claimType}
                onChange={(e) => setClaimType(e.target.value)}
                style={{ width: '100%', padding: 8, borderRadius: 6, border: '1px solid #cbd5e1' }}
              >
                <option value="เปลี่ยนสินค้าใหม่">เปลี่ยนสินค้าใหม่</option>
                <option value="ออกใบลดหนี้/ส่วนลด">ออกใบลดหนี้/ส่วนลด</option>
                <option value="คืนเงิน">คืนเงิน</option>
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 13, marginBottom: 4 }}>อีเมลผู้อนุมัติ (หัวหน้าเซลล์ / ผู้จัดการ)</label>
              <input
                type="email"
                value={approverEmail}
                onChange={(e) => setApproverEmail(e.target.value)}
                required
                style={{ width: '100%', padding: 8, borderRadius: 6, border: '1px solid #cbd5e1' }}
              />
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 13, marginBottom: 4 }}>รายละเอียดปัญหา / อาการที่ลูกค้าแจ้ง *</label>
            <textarea
              rows={2}
              placeholder="เช่น เหล็กเกิดสนิมขุมลึกก่อนกำหนด / ขนาดหน้าตัดคลาดเคลื่อนจากสเปก"
              value={issueDetail}
              onChange={(e) => setIssueDetail(e.target.value)}
              required
              style={{ width: '100%', padding: 8, borderRadius: 6, border: '1px solid #cbd5e1' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 13, marginBottom: 4 }}>ผลการตรวจสอบเบื้องต้น / บันทึกการนัดหมาย</label>
            <input
              type="text"
              placeholder="เช่น ตรวจหน้างานแล้วพบว่าอยู่ในเงื่อนไข รอหัวหน้าเซลล์อนุมัติ"
              value={inspectionNote}
              onChange={(e) => setInspectionNote(e.target.value)}
              style={{ width: '100%', padding: 8, borderRadius: 6, border: '1px solid #cbd5e1' }}
            />
          </div>

          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14 }}>
            <input
              type="checkbox"
              checked={isSpecialCase}
              onChange={(e) => setIsSpecialCase(e.target.checked)}
            />
            ขออนุมัติเป็นกรณีพิเศษ (เช่น ลูกค้าสำคัญ / นอกเงื่อนไขมาตรฐาน ส่งผู้จัดการพิจารณา)
          </label>

          <div>
            <button
              type="submit"
              disabled={submitting}
              style={{ padding: '10px 18px', borderRadius: 6, border: 'none', background: '#16a34a', color: '#fff', fontWeight: 'bold', cursor: 'pointer' }}
            >
              {submitting ? 'กำลังส่งเรื่อง...' : 'ส่งคำขอเคลม & แจ้งเตือนผู้อนุมัติ'}
            </button>
          </div>
        </form>
      </section>

      {/* ส่วนที่ 3: รายการคำขอเคลมและหน้าจออนุมัติ */}
      <section style={{ background: '#fff', padding: 18, borderRadius: 10, border: '1px solid #e2e8f0' }}>
        <h2 style={{ marginTop: 0, fontSize: 18 }}>3. รายการคำขอเคลมและประวัติ Workflow ({claims.length} รายการ)</h2>

        {claims.length === 0 ? (
          <p style={{ color: '#64748b' }}>ยังไม่มีรายการคำขอเคลม ลองส่งรายการแรกจากด้านบนได้เลยครับ</p>
        ) : (
          <div style={{ display: 'grid', gap: 14 }}>
            {claims.map((c) => (
              <div key={c.id} style={{ border: '1px solid #e2e8f0', borderRadius: 8, padding: 14, background: '#fafafa' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                  <div>
                    <strong>{c.claim_no}</strong> | Invoice: <strong>{c.invoices?.invoice_no}</strong> ({c.invoices?.customer_name})
                    {c.is_special_case && (
                      <span style={{ marginLeft: 8, background: '#fef3c7', color: '#92400e', padding: '2px 8px', borderRadius: 10, fontSize: 12 }}>
                        เคสพิเศษ
                      </span>
                    )}
                  </div>
                  <span
                    style={{
                      padding: '4px 10px',
                      borderRadius: 12,
                      fontSize: 12,
                      fontWeight: 'bold',
                      background:
                        c.status === 'อนุมัติแล้ว' ? '#dcfce7' : c.status === 'ไม่อนุมัติ' ? '#fee2e2' : '#fef9c3',
                      color:
                        c.status === 'อนุมัติแล้ว' ? '#166534' : c.status === 'ไม่อนุมัติ' ? '#991b1b' : '#854d0e',
                    }}
                  >
                    {c.status}
                  </span>
                </div>

                <div style={{ marginTop: 8, fontSize: 14 }}>
                  <div><strong>ประเภทเคลม:</strong> {c.claim_type} | <strong>ผู้อนุมัติ:</strong> {c.approver_email}</div>
                  <div><strong>ปัญหาที่แจ้ง:</strong> {c.issue_detail}</div>
                  {c.inspection_note && <div><strong>ผลตรวจ/นัดหมาย:</strong> {c.inspection_note}</div>}
                </div>

                {c.status === 'รออนุมัติ' && (
                  <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                    <button
                      type="button"
                      onClick={() => handleDecision(c, 'อนุมัติแล้ว')}
                      style={{ padding: '6px 14px', borderRadius: 6, border: 'none', background: '#15803d', color: '#fff', cursor: 'pointer' }}
                    >
                      อนุมัติ
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDecision(c, 'ไม่อนุมัติ')}
                      style={{ padding: '6px 14px', borderRadius: 6, border: 'none', background: '#dc2626', color: '#fff', cursor: 'pointer' }}
                    >
                      ไม่อนุมัติ
                    </button>
                  </div>
                )}

                {c.claim_logs && c.claim_logs.length > 0 && (
                  <div style={{ marginTop: 12, paddingTop: 8, borderTop: '1px solid #e2e8f0', fontSize: 12, color: '#475569' }}>
                    <strong>ประวัติการเดินเรื่อง (Audit Log):</strong>
                    <ul style={{ margin: '4px 0 0', paddingLeft: 18 }}>
                      {c.claim_logs.map((log) => (
                        <li key={log.id}>
                          [{new Date(log.created_at).toLocaleString('th-TH')}] <strong>{log.action_by}</strong>: {log.action} ({log.comment})
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}