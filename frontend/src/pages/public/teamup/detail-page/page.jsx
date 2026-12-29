"use client";
import { useEffect, useState } from "react";
import "preline/preline";
import defaultImage from "assets/img/ghouraf/default-avatar.png";
import { MdKeyboardArrowLeft, MdKeyboardArrowRight } from "react-icons/md";
import { FaArrowLeftLong } from "react-icons/fa6";
import { TfiEmail } from "react-icons/tfi";
import { BiCheckShield } from "react-icons/bi";
import { BsFlag } from "react-icons/bs";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "context/AuthContext";
import Loader from "components/common/Loader";
import { toast } from "react-toastify";
import { getFullLocation } from "utils/locationHelper";
import { getChatId } from "utils/firebaseChatHelper";
import ReportAdDialog from "components/common/ReportAdDialog";
import ImageLightbox from "components/common/ImageLightbox";

export default function TeamUpDetailPage() {
    const { id } = useParams();
    const apiUrl = process.env.REACT_APP_API_URL;
    const [teamup, setTeamup] = useState(null);
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();
    const { user, token } = useAuth();
    const [messageLoading, setMessageLoading] = useState(false);
    const [showReport, setShowReport] = useState(false);
    const [lightboxIndex, setLightboxIndex] = useState(null);

    useEffect(() => {
        if (!id) return;

        const fetchTeamUp = async () => {
            try {
                setLoading(true);
                const res = await fetch(`${apiUrl}teamup/${id}`);
                const data = await res.json();

                if (data.success) {
                    setTeamup(data.data);
                } else {
                    console.error("Team Up not found");
                }
            } catch (err) {
                console.error("Error fetching team up:", err);
            } finally {
                setLoading(false);
            }
        };
        fetchTeamUp();
    }, [id, apiUrl]);

    useEffect(() => {
        if (!teamup || typeof window === "undefined") return;

        window.HSCarousel?.autoInit();

        const root = document.querySelector("[data-hs-carousel]");
        if (!root) return;

        const body = root.querySelector(".hs-carousel-body");
        const viewport = body?.parentElement;
        const slides = Array.from(root.querySelectorAll(".hs-carousel-slide"));
        const pagination = root.querySelector(
            "[data-hs-carousel-pagination], .hs-carousel-pagination"
        );
        const thumbs = pagination ? Array.from(pagination.children) : [];

        if (!body || !viewport || slides.length === 0 || thumbs.length === 0) return;

        const centerThumb = (thumbEl) => {
            if (!thumbEl) return;
            const container = pagination;
            const containerRect = container.getBoundingClientRect();
            const elRect = thumbEl.getBoundingClientRect();

            const delta =
                elRect.left + elRect.width / 2 - (containerRect.left + containerRect.width / 2);

            container.scrollTo({
                left: Math.max(0, container.scrollLeft + delta),
                behavior: "smooth",
            });
        };

        let activeIndex = -1;
        const setActiveIndex = (idx) => {
            if (idx === activeIndex) return;
            activeIndex = idx;

            thumbs.forEach((t, i) => {
                t.classList.toggle("hs-carousel-active", i === idx);
                t.classList.toggle("active-thumb", i === idx);
            });

            centerThumb(thumbs[idx]);
        };

        const thresholds = Array.from({ length: 101 }, (_, i) => i / 100);
        const io = new IntersectionObserver(
            (entries) => {
                let best = null;
                for (const e of entries) {
                    if (!best || e.intersectionRatio > best.intersectionRatio) best = e;
                }
                if (!best) return;
                const index = slides.indexOf(best.target);
                if (index !== -1) setActiveIndex(index);
            },
            {
                root: viewport,
                threshold: thresholds,
            }
        );

        slides.forEach((s) => io.observe(s));

        const computeVisibleByOverlap = () => {
            const vp = viewport.getBoundingClientRect();
            let bestIdx = 0;
            let bestArea = -1;
            slides.forEach((s, i) => {
                const r = s.getBoundingClientRect();
                const overlapW = Math.max(0, Math.min(r.right, vp.right) - Math.max(r.left, vp.left));
                const overlapH = Math.max(0, Math.min(r.bottom, vp.bottom) - Math.max(r.top, vp.top));
                const area = overlapW * overlapH;
                if (area > bestArea) {
                    bestArea = area;
                    bestIdx = i;
                }
            });
            setActiveIndex(bestIdx);
        };

        setTimeout(() => {
            computeVisibleByOverlap();
            body.classList.remove("opacity-0");
        }, 120);

        const prev = root.querySelector(".hs-carousel-prev");
        const next = root.querySelector(".hs-carousel-next");
        const arrowHandler = () => setTimeout(computeVisibleByOverlap, 40);

        prev?.addEventListener("click", arrowHandler);
        next?.addEventListener("click", arrowHandler);
        window.addEventListener("resize", computeVisibleByOverlap);

        return () => {
            io.disconnect();
            prev?.removeEventListener("click", arrowHandler);
            next?.removeEventListener("click", arrowHandler);
            window.removeEventListener("resize", computeVisibleByOverlap);
        };
    }, [teamup]);

    if (loading) {
        return <Loader fullScreen />;
    }

    if (!teamup || teamup.is_deleted || teamup.status === "inactive") {
        return <div className="container mt-10 mb-10 text-center h-[200px] items-center flex justify-center">No team up found.</div>;
    }

    const locationString = getFullLocation(teamup.city, teamup.state, teamup.country);

    const images = [
        ...(teamup.photos?.map((p) => p.url) || []),
    ];

    const handleMessageClick = async () => {
        if (!user) {
            toast.warning("Login First");
            return;
        }
        if (!user || !teamup?.user?._id) return;

        if (user._id === teamup.user._id) return;

        try {
            setMessageLoading(true);
            const chatId = await getChatId(user._id, teamup.user._id);
            navigate(`/user/messages/${chatId}?receiverId=${teamup.user._id}`);
            setTimeout(() => {
      navigate("/user/messages", { replace: true });
    }, 50);
        } catch (error) {
            console.error("Error opening chat:", error);
        } finally {
            setMessageLoading(false);
        }
    };

    return (
        <>
            <div className="container user-layout mt-5">
                <button className="text-sm px-4 py-2 font-medium text-black border-[1px] border-[#AACCEE] rounded-[2px]">
                    <Link to={`/team-up`} className="flex items-center gap-2">
                        <FaArrowLeftLong />  Back to Ads
                    </Link>
                </button>
            </div>

            <div className="container user-layout mt-4 grid grid-cols-1 lg:grid-cols-4 gap-0 lg:gap-6">
                <div className="col-span-3 space-y-6">
                    <h2 className="text-[20px] text-black font-semibold">
                        {teamup.title} in {locationString}
                    </h2>
                    <div className="flex flex-col lg:flex-row gap-0 lg:gap-4">
                        <div
                            data-hs-carousel='{
                            "loadingClasses": "opacity-0",
                            "isAutoPlay": true,
                            "interval": 3000
                        }'
                            className="relative"
                        >
                            <div className="hs-carousel flex flex-col gap-2">
                                <div className="relative grow overflow-hidden w-full lg:w-[390px] min-h-96 bg-white rounded-[10px]">
                                    <div className="hs-carousel-body absolute top-0 bottom-0 start-0 flex flex-nowrap transition-transform duration-700 opacity-0">
                                        {images.map((src, idx) => (
                                            <div className="hs-carousel-slide" key={idx}>
                                                <div className="flex justify-center h-full bg-gray-100">
                                                    <img
                                                        src={src}
                                                        alt={`Slide ${idx + 1}`}
                                                        onClick={() => setLightboxIndex(idx)}
                                                        className="object-cover w-full h-full cursor-zoom-in"
                                                    />
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <div className="relative flex items-center">
                                    <button
                                        type="button"
                                        className="hs-carousel-prev mr-1 left-0 z-10 inline-flex justify-center items-center w-8 h-8 bg-[#565ABF] shadow rounded-full text-white"
                                    >
                                        <MdKeyboardArrowLeft size={20} />
                                    </button>

                                    <div
                                        className="hs-carousel-pagination flex mt-2 gap-2 w-full overflow-hidden no-scrollbar scroll-smooth"
                                    >
                                        {images.map((src, idx) => (
                                            <div
                                                key={idx}
                                                className="hs-carousel-pagination-item shrink-0 size-20 cursor-pointer rounded-md overflow-hidden"
                                            >
                                                <img
                                                    src={src}
                                                    alt={`Thumbnail ${idx + 1}`}
                                                    className="object-cover w-full h-full border border-gray-200 rounded-md transition-all"
                                                />
                                            </div>
                                        ))}
                                    </div>


                                    <button
                                        type="button"
                                        className="hs-carousel-next ml-1 right-0 z-10 inline-flex justify-center items-center w-8 h-8 bg-[#565ABF] shadow rounded-full text-white"
                                    >
                                        <MdKeyboardArrowRight size={20} />
                                    </button>
                                </div>
                            </div>
                        </div>
                        <div>
                            <p className="text-black text-[16px] whitespace-pre-line">{teamup.description}</p>
                            {teamup.buddyDescription?.trim() && (
                                <>
                                    <h5 className="text-[16px] text-black font-semibold mt-3 mb-1">Who I'd Like to Team Up With</h5>
                                    <p className="text-black text-[16px] whitespace-pre-line">{teamup.buddyDescription}</p>
                                </>
                            )}
                        </div>
                    </div>
                    <div className="bg-white shadow-xl border border-[#D7D7D7] rounded-[15px] p-4 space-y-3">
                        <h4 className="text-[18px] text-black font-semibold mt-0">{teamup.firstName || teamup.user?.profile?.firstName} {teamup.lastName || teamup.user?.profile?.lastName}</h4>
                        <h5 className="text-[16px] text-black flex items-center gap-2">{teamup.age}, {teamup.gender}</h5>
                        <p>Total budget: ${teamup.budget} / {teamup.budgetType}</p>
                    </div>

                    <div className="g-white shadow-xl border border-[#D7D7D7] rounded-[15px] space-y-3">
                        <h3 className="font-medium bg-[#565ABF] px-4 py-3 text-white rounded-t-[15px]">Availability</h3>
                        <div className="px-4 py-3 mt-0">
                            <table className="text-sm w-full text-black">
                                <tbody>
                                    <tr>
                                        <td className="py-1 w-40 font-medium">Available</td>
                                        <td>Now</td>
                                    </tr>
                                    {/* <tr>
                                        <td className="py-1 w-40 font-medium">Minimum term</td>
                                        <td>None</td>
                                    </tr>
                                    <tr>
                                        <td className="py-1 w-40 font-medium">Maximum term</td>
                                        <td>8 Months</td>
                                    </tr> */}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {teamup.amenities?.length > 0 && (
                        <div className="g-white shadow-xl border border-[#D7D7D7] rounded-[15px] space-y-3">
                            <h3 className="font-medium bg-[#565ABF] px-4 py-3 text-white rounded-t-[15px]">
                                Amenities Required
                            </h3>
                            <div className="flex flex-wrap gap-6 text-sm p-4">
                                {teamup.amenities.map((amenity, idx) => (
                                    <span key={idx} className="text-black">
                                        <span className="text-[#198754] text-[22px]">✔</span>{" "}
                                        {amenity}
                                    </span>
                                ))}
                            </div>
                        </div>
                    )}

                    <div className="g-white shadow-xl border border-[#D7D7D7] rounded-[15px] space-y-3">
                        <h3 className="font-medium bg-[#565ABF] px-4 py-3 text-white rounded-t-[15px]">About Me</h3>
                        <div className="px-4 py-3 mt-0">
                            <table className="text-sm w-full text-black">
                                <tbody>
                                    <tr>
                                        <td className="py-1 w-40 font-medium">Age</td>
                                        <td>{teamup.age}</td>
                                    </tr>
                                    <tr>
                                        <td className="py-1 w-40 font-medium">Any pets?</td>
                                        <td>{teamup.pets ? "Yes" : "No"}</td>
                                    </tr>
                                    {/* <tr>
                                        <td className="py-1 w-40 font-medium">Language</td>
                                        <td>{teamup.language}</td>
                                    </tr> */}
                                    <tr>
                                        <td className="py-1 w-40 font-medium">Occupation</td>
                                        <td>{teamup.occupation}</td>
                                    </tr>
                                    <tr>
                                        <td className="py-1 w-40 font-medium">Gender</td>
                                        <td>{teamup.gender}</td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                    </div>

                    <div className="g-white mb-6 shadow-xl border border-[#D7D7D7] rounded-[15px] space-y-3">
                        <h3 className="font-medium bg-[#565ABF] px-4 py-3 text-white rounded-t-[15px]">New household preferences</h3>
                        <div className="px-4 py-3 mt-0">
                            <table className="text-sm w-full text-black">
                                <tbody>
                                    <tr>
                                        <td className="py-1 w-40 font-medium">Smokers Ok?</td>
                                        <td>{teamup.smoke ? "Yes" : "No"}</td>
                                    </tr>
                                    <tr>
                                        <td className="py-1 w-40 font-medium">Pets Ok?</td>
                                        <td>{teamup.petsPreference ? "Yes" : "No"}</td>
                                    </tr>
                                    {teamup.occupationPreference !== undefined && (
                                        <tr>
                                            <td className="py-1 w-40 font-medium">Occupation</td>
                                            <td>{teamup.occupationPreference}</td>
                                        </tr>
                                    )}
                                    {teamup.minAge !== undefined && (
                                        <tr>
                                            <td className="py-1 w-40 font-medium">Age Range</td>
                                            <td>{teamup.minAge}-{teamup.maxAge}</td>
                                        </tr>
                                    )}
                                    {/* <tr>
                                        <td className="py-1 w-40 font-medium">Gender</td>
                                        <td>{teamup.roommatePref}</td>
                                    </tr> */}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>

                <div className="col-span-1 space-y-4">
                    <div className="bg-white shadow-xl border border-[#D7D7D7] rounded-[4px] p-5 text-center">
                        <img
                            src={teamup.user?.profile?.photo
                                ? `${teamup.user.profile.photo}`
                                : defaultImage}
                            alt="user"
                            className="w-20 h-20 rounded-full mx-auto object-cover"
                        />
                        <h3 className="mt-2 font-semibold text-black mb-1">{teamup.firstName || teamup.user?.profile?.firstName}</h3>
                        <p className="text-sm text-black mb-1">Location: {locationString}</p>
                        <p className="text-sm text-black mb-1">Member since: <span className="text-[#565ABF]">{new Date(teamup.user?.createdAt).toLocaleDateString("en-US", {
                            month: "short",
                            year: "numeric",
                        })}</span></p>
                        <button onClick={handleMessageClick}
                            disabled={user?._id === teamup.user?._id || messageLoading}
                            className={`mt-3 w-1/2 mx-auto lg:w-full flex items-center justify-center gap-2 py-2 rounded-[5px] text-white 
    ${user?._id === teamup.user?._id ? "bg-gray-400 cursor-not-allowed" : "bg-[#565ABF]"}
  `}
                        >
                            {messageLoading ?
                                <div className="flex items-center justify-center w-6 h-6">
                                    <div className="transform scale-50">
                                        <Loader />
                                    </div>
                                </div> : <><TfiEmail /> Message</>}
                        </button>
                    </div>

                    <div className="bg-white shadow-xl border border-[#D7D7D7] rounded-[4px] mb-6 lg:mb-0">
                        <h4 className="text-[18px] font-medium text-black border-b flex items-center gap-2 px-4 py-3"><BiCheckShield color="#198754" size={20} />Stay safe</h4>
              <p className="text-[18px] text-black px-4 py-3">
    <a href="/safety-tips" className="text-[#565ABF]">
      Read our safety & tips guide →
    </a>
  </p>
                        <div className="px-4 mt-0 mb-4">
                            <button
                                onClick={() => {
                                    if (!user) {
                                        toast.warning("Login first.");
                                        return;
                                    }
                                    setShowReport(true);
                                }}
                                disabled={user?._id === teamup.user?._id}
                                className={`flex items-center gap-2 rounded-[5px] text-black px-3 py-2 border-[1px] border-[#B6B6BC] ${user?._id === teamup.user?._id ? "bg-gray-400 cursor-not-allowed text-white" : ""}`}
                            >
                                <BsFlag /> Report this ad
                            </button>
                        </div>
                        <ImageLightbox
                            images={images}
                            index={lightboxIndex}
                            onClose={() => setLightboxIndex(null)}
                            onChange={setLightboxIndex}
                        />
                        {showReport && (
                            <ReportAdDialog
                                show={showReport}
                                onClose={() => setShowReport(false)}
                                postId={teamup._id}
                                postType={
                                    teamup.postCategory === "Spacewanted"
                                        ? "SpaceWanted"
                                        : teamup.postCategory === "Teamup"
                                            ? "TeamUp"
                                            : "Space"
                                }
                                token={token}
                            />
                        )}
                    </div>
                </div>
            </div>

        </>

    );
}