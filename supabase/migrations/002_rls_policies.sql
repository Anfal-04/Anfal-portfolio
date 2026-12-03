-- =============================================================================
-- 002_rls_policies.sql
-- Row-Level Security & Storage Bucket Policies for Supabase Production
-- =============================================================================

-- Helper: checks whether authenticated Supabase user is an active admin
CREATE OR REPLACE FUNCTION public.is_portfolio_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1
    FROM public.admin_users
    WHERE auth_user_id = auth.uid()
      AND is_active = TRUE
      AND role IN ('super_admin', 'admin', 'editor')
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Enable RLS across all 18 tables
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profile ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.experience ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.education ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.publications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blog_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.social_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chatbot_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chatbot_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.knowledge_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chatbot_usage ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_analytics ENABLE ROW LEVEL SECURITY;

-- Public read-only access for published portfolio sections
CREATE POLICY "Public read profile" ON public.profile FOR SELECT USING (TRUE);
CREATE POLICY "Public read project_categories" ON public.project_categories FOR SELECT USING (TRUE);
CREATE POLICY "Public read published projects" ON public.projects FOR SELECT USING (status = 'published' OR public.is_portfolio_admin());
CREATE POLICY "Public read skills" ON public.skills FOR SELECT USING (TRUE);
CREATE POLICY "Public read experience" ON public.experience FOR SELECT USING (TRUE);
CREATE POLICY "Public read education" ON public.education FOR SELECT USING (TRUE);
CREATE POLICY "Public read achievements" ON public.achievements FOR SELECT USING (TRUE);
CREATE POLICY "Public read published publications" ON public.publications FOR SELECT USING (status = 'published' OR public.is_portfolio_admin());
CREATE POLICY "Public read published blog_posts" ON public.blog_posts FOR SELECT USING (status = 'published' OR public.is_portfolio_admin());
CREATE POLICY "Public read visible social_links" ON public.social_links FOR SELECT USING (is_visible = TRUE OR public.is_portfolio_admin());
CREATE POLICY "Public read site_settings" ON public.site_settings FOR SELECT USING (TRUE);

-- Admin full control policies
CREATE POLICY "Admin manage admin_users" ON public.admin_users FOR ALL USING (public.is_portfolio_admin());
CREATE POLICY "Admin manage profile" ON public.profile FOR ALL USING (public.is_portfolio_admin());
CREATE POLICY "Admin manage project_categories" ON public.project_categories FOR ALL USING (public.is_portfolio_admin());
CREATE POLICY "Admin manage projects" ON public.projects FOR ALL USING (public.is_portfolio_admin());
CREATE POLICY "Admin manage skills" ON public.skills FOR ALL USING (public.is_portfolio_admin());
CREATE POLICY "Admin manage experience" ON public.experience FOR ALL USING (public.is_portfolio_admin());
CREATE POLICY "Admin manage education" ON public.education FOR ALL USING (public.is_portfolio_admin());
CREATE POLICY "Admin manage achievements" ON public.achievements FOR ALL USING (public.is_portfolio_admin());
CREATE POLICY "Admin manage publications" ON public.publications FOR ALL USING (public.is_portfolio_admin());
CREATE POLICY "Admin manage blog_posts" ON public.blog_posts FOR ALL USING (public.is_portfolio_admin());
CREATE POLICY "Admin manage social_links" ON public.social_links FOR ALL USING (public.is_portfolio_admin());
CREATE POLICY "Admin manage contact_messages" ON public.contact_messages FOR ALL USING (public.is_portfolio_admin());
CREATE POLICY "Admin manage chatbot_conversations" ON public.chatbot_conversations FOR ALL USING (public.is_portfolio_admin());
CREATE POLICY "Admin manage chatbot_messages" ON public.chatbot_messages FOR ALL USING (public.is_portfolio_admin());
CREATE POLICY "Admin manage knowledge_documents" ON public.knowledge_documents FOR ALL USING (public.is_portfolio_admin());
CREATE POLICY "Admin manage chatbot_usage" ON public.chatbot_usage FOR ALL USING (public.is_portfolio_admin());
CREATE POLICY "Admin manage site_settings" ON public.site_settings FOR ALL USING (public.is_portfolio_admin());
CREATE POLICY "Admin manage site_analytics" ON public.site_analytics FOR ALL USING (public.is_portfolio_admin());

-- Controlled public inserts (server-side API routes use service role; these allow explicit direct inserts safely)
CREATE POLICY "Public submit contact_messages" ON public.contact_messages FOR INSERT WITH CHECK (TRUE);
CREATE POLICY "Public log site_analytics" ON public.site_analytics FOR INSERT WITH CHECK (TRUE);

-- Storage Buckets (run in Supabase SQL editor)
INSERT INTO storage.buckets (id, name, public)
VALUES
  ('portfolio-media', 'portfolio-media', TRUE),
  ('portfolio-documents', 'portfolio-documents', TRUE)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public read portfolio media"
  ON storage.objects FOR SELECT
  USING (bucket_id IN ('portfolio-media', 'portfolio-documents'));

CREATE POLICY "Admin upload portfolio assets"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id IN ('portfolio-media', 'portfolio-documents') AND public.is_portfolio_admin());

CREATE POLICY "Admin delete portfolio assets"
  ON storage.objects FOR DELETE
  USING (bucket_id IN ('portfolio-media', 'portfolio-documents') AND public.is_portfolio_admin());
