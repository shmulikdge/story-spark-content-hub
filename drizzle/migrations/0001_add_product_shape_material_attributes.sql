ALTER TABLE public.products
  ADD COLUMN shapes text[] NOT NULL DEFAULT '{}',
  ADD COLUMN materials text[] NOT NULL DEFAULT '{}',
  ADD COLUMN attributes_analyzed_at timestamptz;

COMMENT ON COLUMN public.products.shapes IS 'Product shape filter IDs: round, rectangular, square, oval, house.';
COMMENT ON COLUMN public.products.materials IS 'Product material filter IDs; image-derived values are estimates.';
COMMENT ON COLUMN public.products.attributes_analyzed_at IS 'Last AI image-analysis time; null means text/manual attributes only.';