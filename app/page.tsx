import { Hero } from "@/components/home/Hero";
import { BrandRail, CategoryRail, SectionHeader } from "@/components/home/Rails";
import { CollectionExchangeBanners, NewArrivals, OpeningAndHot, PopularSection } from "@/components/home/Sections";
import { pageMetadata } from "@/lib/seo";
import { SITE_DESCRIPTION, SITE_TITLE } from "./site";

export const metadata = pageMetadata({ title: SITE_TITLE, description: SITE_DESCRIPTION, path: "/" });

export default function Home() {
  return (
    <div className="mx-auto max-w-[1320px] px-4 pt-5 md:px-8 md:pt-8">
      <Hero />
      <section className="mt-12 md:mt-16" aria-label="카테고리">
        <CategoryRail />
      </section>
      <div className="mt-16 md:mt-20">
        <OpeningAndHot />
      </div>
      <div className="mt-16 md:mt-24">
        <PopularSection />
      </div>
      <div className="mt-16 md:mt-24">
        <CollectionExchangeBanners />
      </div>
      <div className="mt-16 md:mt-24">
        <NewArrivals />
      </div>
      <section className="mt-16 md:mt-24">
        <SectionHeader eyebrow="BRAND" title="인기 브랜드 & 캐릭터" />
        <BrandRail />
      </section>
    </div>
  );
}
//
