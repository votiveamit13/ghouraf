import axios from "axios";
import React, { useEffect, useRef } from "react";
import { getSession } from "utils/sessionManager";

export default function AdBanner({ ad }) {
    const apiUrl = process.env.REACT_APP_API_URL;
    const ref = useRef();

    useEffect(() => {
        const sessionId = getSession();
        const viewKey = `ad_viewed_${sessionId}_${ad._id}`;

        const hasAlreadyViewed = sessionStorage.getItem(viewKey);

        if (hasAlreadyViewed) return;

        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0].isIntersecting) {
                    sessionStorage.setItem(viewKey, "true");

                    axios.post(`${apiUrl}ads/${ad._id}/view`).catch(() => { });

                    observer.disconnect();
                }
            },
            { threshold: 0.6 }
        );

        if (ref.current) observer.observe(ref.current);

        return () => observer.disconnect();
    }, [ad]);

    const handleClick = () => {
        axios.get(`${apiUrl}ads/${ad._id}/click`).catch(() => { });
    };

    const getAdUrl = (url) => {
        if (!url) return "#";
        return /^https?:\/\//i.test(url) ? url : `https://${url}`;
    };

    if (!ad) return null;

    return (

        <div ref={ref} className="relative mb-4 p-4 bg-white border h-auto rounded-[12px] shadow-xl">
            <div className="absolute top-[-2px] left-[-2px] bg-yellow-300 text-black text-xs font-semibold px-2 py-1 rounded mb-2 inline-block">
                Advertisement
            </div>

            <a
                href={getAdUrl(ad.url)}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 break-all"
                onClick={handleClick}
            >
                <div>
                    <h4 className="font-semibold text-[24px] text-black mb-2">{ad.title}</h4>

                </div>
                <div>
                    <picture>
                        {ad.mobileImage && <source media="(max-width: 767px)" srcSet={ad.mobileImage} />}
                        <img
                            src={ad.image}
                            alt={ad.title}
                            className="w-full h-auto max-h-[420px] object-contain rounded-md border"
                        />
                    </picture>
                </div>
            </a>
        </div>
    );
}
