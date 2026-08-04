import { PageHeader } from "@/components/layout/Heading/PageHeader"
import { useIsUserActive } from "@/hooks/useIsUserActive"
import { DMChannelListItem } from "@/utils/channel/ChannelListProvider"
import { Badge, Flex, Heading, Text } from "@radix-ui/themes"
import { UserAvatar } from "@/components/common/UserAvatar"
import { useContext, useMemo } from "react"
import useFetchChannelMembers from "@/hooks/fetchers/useFetchChannelMembers"
import ChannelHeaderMenu from "./ChannelHeaderMenu"
import { BiChevronLeft } from "react-icons/bi"
import { Link } from "react-router-dom"
import { useGetUser } from "@/hooks/useGetUser"
import useIsUserOnLeave from "@/hooks/fetchers/useIsUserOnLeave"
import { UserContext } from "@/utils/auth/UserProvider"
import { replaceCurrentUserFromDMChannelName } from "@/utils/operations"
import { useIsDesktop } from "@/hooks/useMediaQuery"
import { useAtomValue } from "jotai"
import { lastWorkspaceAtom } from "@/utils/lastVisitedAtoms"
import dayjs from 'dayjs'
import relativeTime from 'dayjs/plugin/relativeTime'
dayjs.extend(relativeTime)

const getLastSeenText = (isActive: boolean, lastSeen?: string): string | null => {
    if (isActive) return 'Active now'
    if (!lastSeen) return null
    const d = dayjs(lastSeen)
    if (!d.isValid()) return null
    const diffMin = dayjs().diff(d, 'minute')
    if (diffMin < 1) return 'last seen just now'
    if (diffMin < 60) return `last seen ${diffMin}m ago`
    const diffHr = dayjs().diff(d, 'hour')
    if(diffHr < 24) return `last seen ${diffHr}h ago`
    const diffDay = dayjs().diff(d, 'day')
    if (diffDay ===1) return 'last seen yesterday'
    return `last seen ${d.format('DD/MM/YY')}`
}

interface DMChannelHeaderProps {
    channelData: DMChannelListItem,
}

export const DMChannelHeader = ({ channelData }: DMChannelHeaderProps) => {

    const { currentUser } = useContext(UserContext)

    const { channelMembers } = useFetchChannelMembers(channelData.name)

    // There are two people in a DM channel, the user (you) and the peer (the other person)
    // If channelData.is_self_message is 1, then the user is having a conversation with themself

    const peer = channelData.peer_user_id
    const isActive = useIsUserActive(channelData.peer_user_id)

    const { isBot, fullName, userImage } = useMemo(() => {

        const peerUserData = channelMembers?.[peer]

        const isBot = peerUserData?.type === 'Bot'

        return {
            fullName: peerUserData?.full_name ?? peer,
            userImage: peerUserData?.user_image ?? '',
            isBot
        }

    }, [channelMembers, peer])

    const user = useGetUser(peer)

    const isUserOnLeave = useIsUserOnLeave(peer)

    const userName = fullName ?? peer ?? replaceCurrentUserFromDMChannelName(channelData.channel_name, currentUser)

    const isDesktop = useIsDesktop()

    const lastWorkspace = useAtomValue(lastWorkspaceAtom)

    return (
        <PageHeader>
            <Flex gap='3' align='center'>
                <Link to={`/${lastWorkspace}`} className="block bg-transparent hover:bg-transparent active:bg-transparent sm:hidden">
                    <BiChevronLeft size='24' className="block text-gray-12" />
                </Link>
                <UserAvatar
                    key={peer}
                    alt={userName}
                    src={userImage}
                    isActive={isActive}
                    availabilityStatus={user?.availability_status}
                    skeletonSize='6'
                    isBot={isBot}
                    size={isDesktop ? '2' : '1'} />
                <Flex direction='column'>
                    <Heading size={{
                        initial: '4',
                        sm: '5'
                    }}>
                        <div className="flex items-center gap-2">
                            {userName}
                            {!user && <Badge color='gray' variant='soft'>Deleted</Badge>}
                            {user?.enabled === 0 && <Badge color='gray' variant='soft'>Disabled</Badge>}
                            {user?.custom_status && <Badge color='gray' className='font-semibold px-1.5 py-0.5'>{user.custom_status}</Badge>}
                            {isUserOnLeave && <Badge color="yellow" variant="surface">On Leave</Badge>}
                            {isBot && <Badge color='gray' className='font-semibold px-1.5 py-0.5'>Bot</Badge>}
                        </div>
                    </Heading>
                    {!isBot && getLastSeenText(isActive, user?.last_seen) && (
                        <Text size='1' color='gray'>
                            {getLastSeenText(isActive, user?.last_seen)}
                        </Text>
                    )}
                </Flex>
            </Flex>
            <Flex gap='4' align='center'>
                <ChannelHeaderMenu channelData={channelData} />
            </Flex>
        </PageHeader>
    )
}