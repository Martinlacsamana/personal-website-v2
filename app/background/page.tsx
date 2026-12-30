"use client"
import React from "react"
import Hero from "@/components/about/Hero"
import PersonalityIntro from "@/components/about/PersonalityIntro"
import LeadingWithLove from "@/components/about/LeadingWithLove"
import MyRoots from "@/components/about/MyRoots"
import ChildhoodPhoto from "@/components/about/ChildhoodPhoto"

const Background = () => {
    return (
        <div className="bg-black">
            <Hero />
            <PersonalityIntro />
            <LeadingWithLove />
            <MyRoots />
            <ChildhoodPhoto />
        </div>
    )
}

export default Background
