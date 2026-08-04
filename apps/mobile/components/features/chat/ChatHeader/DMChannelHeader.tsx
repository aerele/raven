import DMChannelInfoModal from '@components/features/channel-settings/DMChannelInfoModal'
import UserAvatar from '@components/layout/UserAvatar'
import { useIsUserActive } from '@hooks/useIsUserActive'
import { useGetUser } from '@raven/lib/hooks/useGetUser'
import { DMChannelListItem } from '@raven/types/common/ChannelListItem'
import { useState } from 'react'
import { Text, View } from 'react-native'
import { TouchableOpacity } from '@gorhom/bottom-sheet'
import ChevronDownIcon from '@assets/icons/ChevronDownIcon.svg'
import { useColorScheme } from '@hooks/useColorScheme'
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
    if (diffHr < 24) return `last seen ${diffHr}h ago`
    const diffDay = dayjs().diff(d, 'day')
    if (diffDay === 1) return 'last seen yesterday'
    return `last seen ${d.format('DD/MM/YY')}`
}

const DMChannelHeader = ({ channelData }: { channelData: DMChannelListItem }) => {

    const peer = channelData.peer_user_id
    const user = useGetUser(peer)
    const isActive = useIsUserActive(channelData.peer_user_id)
    const { colors } = useColorScheme()

    const [isModalVisible, setModalVisible] = useState(false)

    const handleOnTitlePress = () => {
        setModalVisible(true)
    }

    return (
        <>
            <TouchableOpacity activeOpacity={0.5} className='flex-1' onPress={handleOnTitlePress}>
                <View className='flex-row items-center rounded-md p-1 gap-2.5'>
                    <UserAvatar
                        src={user?.user_image ?? ''}
                        alt={user?.full_name ?? peer}
                        isActive={isActive}
                        availabilityStatus={user?.availability_status}
                        avatarProps={{ className: "w-6 h-6" }}
                        fallbackProps={{ className: "rounded-[4px]" }}
                        textProps={{ className: "text-xs font-medium" }}
                        imageProps={{ className: "rounded-[4px]" }}
                        indicatorProps={{ className: "h-2 w-2" }}
                    />
                    <View className='flex-col gap-0.5'>
                        <View className='flex-row items-center gap-1.5'>
                            <Text className='text-base font-semibold text-foreground'>{user?.full_name ?? peer}</Text>
                            {user?.type === 'Bot' ? <Text className='text-xs bg-card-background font-medium text-foreground/65 rounded-md px-1.5 py-0.5'>{user?.type}</Text> : null}
                            <ChevronDownIcon height={22} width={22} fill={colors.icon} />
                        </View>
                        {user?.type !== 'Bot' && getLastSeenText(isActive, user?.last_seen) && (
                            <Text className='text-xs text-muted-foreground'>{getLastSeenText(isActive, user?.last_seen)}</Text>
                        )}
                    </View>
                </View>

            </TouchableOpacity>
            <DMChannelInfoModal
                channel={channelData}
                isModalVisible={isModalVisible}
                setModalVisible={setModalVisible} />
        </>
    )
}

export default DMChannelHeader