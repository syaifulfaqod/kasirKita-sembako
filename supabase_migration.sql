-- =============================================================
-- SUPABASE MIGRATION: KasirKita Online-Realtime
-- Jalankan SQL ini di Supabase SQL Editor (Dashboard → SQL Editor)
-- =============================================================

-- 1. TABEL TOKO
CREATE TABLE IF NOT EXISTS toko (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  name TEXT DEFAULT 'KASIR KITA',
  address TEXT DEFAULT '',
  phone TEXT DEFAULT '',
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id)
);

-- 2. TABEL KASIR (PIN Config)
CREATE TABLE IF NOT EXISTS kasir (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  owner_pin TEXT DEFAULT '1234',
  employee_pin TEXT DEFAULT '0000',
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id)
);

-- 3. TABEL KATEGORI
CREATE TABLE IF NOT EXISTS kategori (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 4. TABEL BARANG
CREATE TABLE IF NOT EXISTS barang (
  id TEXT NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  name TEXT DEFAULT '',
  price INTEGER DEFAULT 0,
  reseller_price INTEGER DEFAULT 0,
  category TEXT DEFAULT '',
  stock INTEGER DEFAULT 0,
  is_unlimited BOOLEAN DEFAULT true,
  image TEXT DEFAULT '',
  color TEXT DEFAULT '',
  icon TEXT DEFAULT '',
  updated_at TIMESTAMPTZ DEFAULT now(),
  PRIMARY KEY (id, user_id)
);

-- 5. TABEL TRANSAKSI
CREATE TABLE IF NOT EXISTS transaksi (
  id TEXT NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  date TEXT,
  total INTEGER DEFAULT 0,
  status TEXT DEFAULT 'Lunas',
  customer_name TEXT DEFAULT 'Umum',
  payment_method TEXT DEFAULT 'Tunai',
  amount_paid INTEGER DEFAULT 0,
  debt INTEGER DEFAULT 0,
  change_amount INTEGER DEFAULT 0,
  mode TEXT DEFAULT 'Normal',
  cashier TEXT DEFAULT 'Admin',
  items JSONB DEFAULT '[]'::jsonb,
  history JSONB DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ DEFAULT now(),
  PRIMARY KEY (id, user_id)
);

-- 6. TABEL CATATAN
CREATE TABLE IF NOT EXISTS catatan (
  id TEXT NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  title TEXT DEFAULT '',
  content TEXT DEFAULT '',
  date TEXT,
  updated_at TIMESTAMPTZ DEFAULT now(),
  PRIMARY KEY (id, user_id)
);

-- =============================================================
-- ROW LEVEL SECURITY (RLS)
-- Setiap user hanya bisa akses data miliknya sendiri
-- =============================================================

ALTER TABLE toko ENABLE ROW LEVEL SECURITY;
ALTER TABLE kasir ENABLE ROW LEVEL SECURITY;
ALTER TABLE kategori ENABLE ROW LEVEL SECURITY;
ALTER TABLE barang ENABLE ROW LEVEL SECURITY;
ALTER TABLE transaksi ENABLE ROW LEVEL SECURITY;
ALTER TABLE catatan ENABLE ROW LEVEL SECURITY;

-- Policy: Users can SELECT, INSERT, UPDATE, DELETE their own data only
CREATE POLICY "Users can CRUD own toko" ON toko
  FOR ALL USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can CRUD own kasir" ON kasir
  FOR ALL USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can CRUD own kategori" ON kategori
  FOR ALL USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can CRUD own barang" ON barang
  FOR ALL USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can CRUD own transaksi" ON transaksi
  FOR ALL USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can CRUD own catatan" ON catatan
  FOR ALL USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- =============================================================
-- REALTIME: Enable realtime on all tables
-- =============================================================

ALTER PUBLICATION supabase_realtime ADD TABLE barang;
ALTER PUBLICATION supabase_realtime ADD TABLE transaksi;
ALTER PUBLICATION supabase_realtime ADD TABLE catatan;
ALTER PUBLICATION supabase_realtime ADD TABLE toko;
ALTER PUBLICATION supabase_realtime ADD TABLE kasir;
ALTER PUBLICATION supabase_realtime ADD TABLE kategori;

-- =============================================================
-- AUTO-UPDATE updated_at TRIGGER
-- =============================================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_updated_at_toko
  BEFORE UPDATE ON toko
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER set_updated_at_kasir
  BEFORE UPDATE ON kasir
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER set_updated_at_kategori
  BEFORE UPDATE ON kategori
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER set_updated_at_barang
  BEFORE UPDATE ON barang
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER set_updated_at_transaksi
  BEFORE UPDATE ON transaksi
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER set_updated_at_catatan
  BEFORE UPDATE ON catatan
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
