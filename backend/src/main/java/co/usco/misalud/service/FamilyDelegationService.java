package co.usco.misalud.service;

import co.usco.misalud.domain.entity.FamilyDelegation;
import co.usco.misalud.domain.entity.User;
import co.usco.misalud.dto.request.CreateDelegationRequest;
import co.usco.misalud.dto.response.FamilyDelegationDto;
import co.usco.misalud.dto.response.PatientClinicalSummaryDto;
import co.usco.misalud.dto.response.PatientDelegationsResponse;
import co.usco.misalud.exception.BusinessRuleException;
import co.usco.misalud.exception.ConflictException;
import co.usco.misalud.exception.ResourceNotFoundException;
import co.usco.misalud.mapper.UserMapper;
import co.usco.misalud.repository.FamilyDelegationRepository;
import co.usco.misalud.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class FamilyDelegationService {

    private final FamilyDelegationRepository delegationRepository;
    private final UserRepository userRepository;
    private final UserService userService;
    private final UserMapper userMapper;

    @Transactional(readOnly = true)
    public PatientDelegationsResponse getDelegations(Long patientId) {
        List<FamilyDelegationDto> granted = delegationRepository
            .findByGrantorIdAndActiveTrueOrderByCreatedAtDesc(patientId)
            .stream()
            .map(this::toDto)
            .toList();
        List<FamilyDelegationDto> received = delegationRepository
            .findByDelegateIdAndActiveTrueOrderByCreatedAtDesc(patientId)
            .stream()
            .map(this::toDto)
            .toList();
        return new PatientDelegationsResponse(granted, received);
    }

    @Transactional
    public FamilyDelegationDto grantDelegation(Long grantorId, CreateDelegationRequest request) {
        User grantor = userRepository.findById(grantorId)
            .orElseThrow(() -> new ResourceNotFoundException("user.notFound", "Patient not found"));

        User delegate = userRepository
            .findByDocumentNumberAndDocumentTypeIgnoreCase(
                request.getDocumentNumber().trim(),
                request.getDocumentType().trim()
            )
            .orElseThrow(() -> new ResourceNotFoundException("user.notFound", "Delegate user not found"));

        if (grantor.getId().equals(delegate.getId())) {
            throw new BusinessRuleException("delegation.cannotSelf", "Cannot delegate access to yourself");
        }
        if (delegationRepository.existsByGrantorIdAndDelegateIdAndActiveTrue(grantor.getId(), delegate.getId())) {
            throw new ConflictException("delegation.alreadyExists", "Active delegation already exists for this user");
        }

        FamilyDelegation saved = delegationRepository.save(FamilyDelegation.builder()
            .grantor(grantor)
            .delegate(delegate)
            .relationship(request.getRelationship().trim())
            .active(true)
            .createdAt(LocalDateTime.now())
            .build());
        return toDto(saved);
    }

    @Transactional
    public void revokeDelegation(Long currentUserId, Long delegationId) {
        FamilyDelegation delegation = delegationRepository.findById(delegationId)
            .orElseThrow(() -> new ResourceNotFoundException("delegation.notFound", "Delegation not found"));
        if (!delegation.getGrantor().getId().equals(currentUserId)
            && !delegation.getDelegate().getId().equals(currentUserId)) {
            throw new BusinessRuleException("delegation.accessDenied", "Not authorized to revoke this delegation");
        }
        delegation.setActive(false);
        delegationRepository.save(delegation);
    }

    @Transactional(readOnly = true)
    public PatientClinicalSummaryDto getDelegatedPatientSummary(Long delegateId, Long grantorId) {
        if (!delegationRepository.existsByGrantorIdAndDelegateIdAndActiveTrue(grantorId, delegateId)) {
            throw new BusinessRuleException("delegation.accessDenied", "No active family delegation for this patient");
        }
        return userService.getPatientClinicalSummary(grantorId, 0, 10);
    }

    private FamilyDelegationDto toDto(FamilyDelegation d) {
        return new FamilyDelegationDto(
            d.getId(),
            userMapper.toSummary(d.getGrantor()),
            userMapper.toSummary(d.getDelegate()),
            d.getRelationship(),
            d.isActive(),
            d.getCreatedAt()
        );
    }
}
